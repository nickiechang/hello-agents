#!/usr/bin/env python3
"""
Python → JavaScript converter v2.

Improvements over v1:
  - Phase 1: join multi-line Python statements (bracket-depth tracking)
  - Phase 2: proper `}` insertion via indent/block stack
  - Keyword arguments  →  object literal  { k: v }
  - **kwargs / *args in signatures  →  ...kwargs / ...args
  - Class methods have no `function` keyword
  - Decorators: @staticmethod/@classmethod → static prefix
  - String repetition "x" * n  →  "x".repeat(n)
  - super().__init__(...)  →  super(...)
"""

import os, re, sys

# ══════════════════════════════════════════════════════════════
# Low-level helpers
# ══════════════════════════════════════════════════════════════

def indent_of(line: str) -> int:
    return len(line) - len(line.lstrip())

def js_ind(py_ind: int) -> str:
    """4-space Python indent → 2-space JS indent."""
    return '  ' * (py_ind // 4) + ' ' * (py_ind % 4)

def net_brackets(s: str) -> int:
    """Net open-bracket change in *s*, ignoring string contents & comments."""
    depth = 0
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c == '#':
            break
        if c in ('"', "'"):
            q = s[i:i+3] if s[i:i+3] in ('"""', "'''") else c
            end = s.find(q, i + len(q))
            i = (end + len(q)) if end != -1 else n
            continue
        if c in '([{':
            depth += 1
        elif c in ')]}':
            depth -= 1
        i += 1
    return depth

def find_matching(s: str, start: int) -> int:
    """Return index of the bracket closing s[start]."""
    open_c = s[start]
    close_c = {'{': '}', '[': ']', '(': ')'}[open_c]
    depth = 1
    i = start + 1
    while i < len(s) and depth > 0:
        c = s[i]
        if c in ('"', "'"):
            q = s[i:i+3] if s[i:i+3] in ('"""', "'''") else c
            end = s.find(q, i + len(q))
            i = (end + len(q)) if end != -1 else len(s)
            continue
        if c == open_c:
            depth += 1
        elif c == close_c:
            depth -= 1
        i += 1
    return i - 1

def split_args(s: str) -> list:
    """Split *s* by top-level commas (respects nested brackets & strings)."""
    parts, cur, depth = [], [], 0
    i = 0
    while i < len(s):
        c = s[i]
        if c in ('"', "'"):
            q = s[i:i+3] if s[i:i+3] in ('"""', "'''") else c
            end = s.find(q, i + len(q))
            seg = s[i: end + len(q)] if end != -1 else s[i:]
            cur.append(seg)
            i = (end + len(q)) if end != -1 else len(s)
            continue
        if c in '([{':
            depth += 1
        elif c in ')]}':
            depth -= 1
        elif c == ',' and depth == 0:
            parts.append(''.join(cur).strip())
            cur = []
            i += 1
            continue
        cur.append(c)
        i += 1
    if cur:
        parts.append(''.join(cur).strip())
    return [p for p in parts if p]

# ══════════════════════════════════════════════════════════════
# Phase 1 – join multi-line Python statements
# ══════════════════════════════════════════════════════════════

def join_multiline(source: str) -> list:
    """
    Return a list of *logical* Python lines.
    Continuation lines (open brackets across lines) are joined into one string.
    Triple-quoted string blocks are kept as-is (multi-line within one entry).
    """
    raw = source.split('\n')
    result = []
    buf = []
    depth = 0
    in_triple = False
    triple_q = ''

    def flush():
        if not buf:
            return
        ind = indent_of(buf[0])
        if len(buf) == 1:
            result.append(buf[0])
        else:
            parts = []
            for idx, ln in enumerate(buf):
                s = ln.strip()
                if idx > 0:
                    # strip trailing inline comment when joining
                    s = re.sub(r'\s*#(?!["\']).*$', '', s).strip()
                if s:
                    parts.append(s)
            result.append(' ' * ind + ' '.join(parts))
        buf.clear()

    for line in raw:
        stripped = line.strip()

        # ── inside a triple-quoted string ──────────────────────────────
        if in_triple:
            buf.append(line)
            if triple_q in line:
                in_triple = False
                triple_q = ''
                if depth <= 0:
                    depth = 0
                    flush()
            continue

        # ── blank lines ─────────────────────────────────────────────────
        if not stripped:
            if depth == 0:
                flush()
                result.append('')
            continue

        # ── top-level comment lines ─────────────────────────────────────
        if stripped.startswith('#') and depth == 0:
            flush()
            result.append(line)
            continue

        # ── detect triple-quote opening ─────────────────────────────────
        if not in_triple:
            for q in ('"""', "'''"):
                cnt = stripped.count(q)
                if cnt % 2 == 1:          # odd → opens a multi-line string
                    in_triple = True
                    triple_q = q
                    break

        d = 0 if in_triple else net_brackets(line)
        buf.append(line)
        depth += d

        if depth <= 0 and not in_triple:
            depth = 0
            flush()

    flush()
    return result

# ══════════════════════════════════════════════════════════════
# Expression conversion helpers
# ══════════════════════════════════════════════════════════════

def _is_kwarg(s: str) -> bool:
    """True if s looks like  name=value  (keyword arg, not ==)."""
    return bool(re.match(r'^[a-zA-Z_]\w*\s*=(?!=)', s.strip()))

def convert_call_args(args_str: str) -> str:
    """Convert Python call args string to JS, handling **kwargs & keyword args."""
    if not args_str.strip():
        return ''
    parts = split_args(args_str)
    positional, keyword = [], []
    for part in parts:
        p = part.strip()
        if not p:
            continue
        if p.startswith('**'):
            keyword.append(f'...{convert_expr(p[2:])}')
        elif p.startswith('*'):
            positional.append(f'...{convert_expr(p[1:])}')
        elif _is_kwarg(p):
            eq = p.index('=')
            k, v = p[:eq].strip(), p[eq+1:].strip()
            keyword.append(f'{k}: {convert_expr(v)}')
        else:
            positional.append(convert_expr(p))
    if keyword:
        kw_obj = '{ ' + ', '.join(keyword) + ' }'
        return ', '.join(positional + [kw_obj])
    return ', '.join(positional)

def _has_kwarg(args_str: str) -> bool:
    parts = split_args(args_str)
    return any(p.strip().startswith('**') or _is_kwarg(p) for p in parts)

def _convert_calls(s: str) -> str:
    """Recursively convert keyword-argument function calls inside expression s."""
    result = []
    i = 0
    while i < len(s):
        m = re.search(r'(?<!\w)([A-Za-z_]\w*)\s*(\()', s[i:])
        if not m:
            result.append(s[i:])
            break
        pre = s[i: i + m.start()]
        func_name = m.group(1)
        paren_open = i + m.start(2)
        result.append(pre)
        try:
            paren_close = find_matching(s, paren_open)
        except Exception:
            result.append(s[i + m.start():])
            i = len(s)
            break
        args_str = s[paren_open+1: paren_close]
        if _has_kwarg(args_str):
            converted = convert_call_args(args_str)
        else:
            # still recurse into positional args
            parts = split_args(args_str)
            converted = ', '.join(convert_expr(p) for p in parts if p.strip())
        result.append(f'{func_name}({converted})')
        i = paren_close + 1
    return ''.join(result)

# ══════════════════════════════════════════════════════════════
# Main expression converter
# ══════════════════════════════════════════════════════════════

def convert_expr(s: str) -> str:
    if not s:
        return s
    s = s.strip()

    # ── f-strings ──────────────────────────────────────────────
    def fstr(inner):
        return '`' + re.sub(r'\{([^{}]+)\}', r'${\1}', inner) + '`'

    s = re.sub(r'f"""(.*?)"""',    lambda m: fstr(m.group(1)), s, flags=re.DOTALL)
    s = re.sub(r"f'''(.*?)'''",    lambda m: fstr(m.group(1)), s, flags=re.DOTALL)
    s = re.sub(r'f"((?:[^"\\]|\\.)*?)"', lambda m: fstr(m.group(1)), s)
    s = re.sub(r"f'((?:[^'\\]|\\.)*?)'", lambda m: fstr(m.group(1)), s)
    # ── regular triple-quoted strings → backtick template literals ──
    s = re.sub(r'"""(.*?)"""', lambda m: '`' + m.group(1).replace('`', '\\`') + '`', s, flags=re.DOTALL)
    s = re.sub(r"'''(.*?)'''", lambda m: '`' + m.group(1).replace('`', '\\`') + '`', s, flags=re.DOTALL)
    # ── string * n  →  "".repeat(n) ────────────────────────────
    s = re.sub(r'"((?:[^"\\]|\\.)*?)"\s*\*\s*(\w+)', r'"\1".repeat(\2)', s)
    s = re.sub(r"'((?:[^'\\]|\\.)*?)'\s*\*\s*(\w+)", r"'\1'.repeat(\2)", s)
    s = re.sub(r'(\w+)\s*\*\s*"((?:[^"\\]|\\.)*?)"', r'"\2".repeat(\1)', s)
    s = re.sub(r"(\w+)\s*\*\s*'((?:[^'\\]|\\.)*?)'", r"'\2'.repeat(\1)", s)

    # ── literals ────────────────────────────────────────────────
    s = re.sub(r'\bNone\b',  'null',  s)
    s = re.sub(r'\bTrue\b',  'true',  s)
    s = re.sub(r'\bFalse\b', 'false', s)

    # ── None checks (before generic 'is') ───────────────────────
    s = re.sub(r'\bis\s+not\s+None\b', '!== null', s)
    s = re.sub(r'\bis\s+None\b',       '=== null', s)

    # ── identity / boolean ──────────────────────────────────────
    s = re.sub(r'\bis\s+not\b', '!==', s)
    s = re.sub(r'\bis\b',       '===', s)

    # ── not in / in ─────────────────────────────────────────────
    s = re.sub(
        r'([A-Za-z_][\w.]*)\s+not\s+in\s+([A-Za-z_][\w.]*(?:\(.*?\)|\[.*?\])*)',
        r'!\2.includes(\1)', s)
    s = re.sub(
        r'([A-Za-z_][\w.]*)\s+in\s+([A-Za-z_][\w.]*(?:\(.*?\)|\[.*?\])*)',
        r'\2.includes(\1)', s)

    s = re.sub(r'\bnot\s+', '!', s)
    s = re.sub(r'\band\b',  '&&', s)
    s = re.sub(r'\bor\b',   '||', s)

    # ── math ────────────────────────────────────────────────────
    s = re.sub(r'(\w+)\s*\*\*\s*(\w+)', r'Math.pow(\1, \2)', s)
    s = re.sub(r'(\w+)\s*//\s*(\w+)',   r'Math.floor(\1 / \2)', s)

    # ── self → this ─────────────────────────────────────────────
    s = re.sub(r'\bself\.', 'this.', s)

    # ── builtins ─────────────────────────────────────────────────
    s = re.sub(r'\bprint\(',  'console.log(', s)
    s = re.sub(r'\blen\((\w[\w.]*)\)', r'\1.length', s)
    s = re.sub(r'\bstr\(',    'String(', s)
    s = re.sub(r'\bint\(([^)]+)\)', r'parseInt(\1, 10)', s)
    s = re.sub(r'\bfloat\(',  'parseFloat(', s)
    s = re.sub(r'\blist\(',   'Array.from(', s)
    s = re.sub(r'\btuple\(',  'Array.from(', s)
    s = re.sub(r'\bset\(',    'new Set(', s)
    s = re.sub(r'\bbool\(',   'Boolean(', s)
    s = re.sub(r'\babs\(',    'Math.abs(', s)
    s = re.sub(r'\bmax\(',    'Math.max(', s)
    s = re.sub(r'\bmin\(',    'Math.min(', s)
    s = re.sub(r'\bround\(',  'Math.round(', s)
    s = re.sub(r'\bmath\.',   'Math.', s)
    s = re.sub(r'\bsorted\((\w+)\)',   r'[...\1].sort()',    s)
    s = re.sub(r'\breversed\((\w+)\)', r'[...\1].reverse()', s)
    s = re.sub(r'\benumerate\(', '/* enumerate( */', s)
    s = re.sub(r'\brange\((\d+)\)', r'Array.from({length: \1}, (_, i) => i)', s)
    s = re.sub(r'\bhasattr\((\w+),\s*([^)]+)\)', r'\1[\2] !== undefined', s)
    s = re.sub(r'\btype\(([^)]+)\)',    r'typeof \1', s)
    s = re.sub(r'\bisinstance\(([^,]+),\s*([^)]+)\)', r'\1 instanceof \2', s)
    s = re.sub(r'\bcallable\(([^)]+)\)', r'typeof \1 === "function"', s)

    # ── string methods ────────────────────────────────────────────
    s = re.sub(r'\.strip\(\)',    '.trim()',      s)
    s = re.sub(r'\.lstrip\(\)',   '.trimStart()', s)
    s = re.sub(r'\.rstrip\(\)',   '.trimEnd()',   s)
    s = re.sub(r'\.startswith\(', '.startsWith(', s)
    s = re.sub(r'\.endswith\(',   '.endsWith(',   s)
    s = re.sub(r'\.upper\(\)',    '.toUpperCase()', s)
    s = re.sub(r'\.lower\(\)',    '.toLowerCase()', s)

    # ── list methods ──────────────────────────────────────────────
    s = re.sub(r'\.append\(',          '.push(',        s)
    s = re.sub(r'\.extend\(([^)]+)\)', r'.push(...\1)', s)
    s = re.sub(r'\.pop\(0\)',          '.shift()',      s)
    s = re.sub(r'\.insert\(0,\s*([^)]+)\)', r'.unshift(\1)', s)

    # ── dict methods ───────────────────────────────────────────────
    s = re.sub(r'(\w+)\.items\(\)',   r'Object.entries(\1)', s)
    s = re.sub(r'(\w+)\.keys\(\)',    r'Object.keys(\1)',    s)
    s = re.sub(r'(\w+)\.values\(\)',  r'Object.values(\1)',  s)
    s = re.sub(r'(\w+)\.get\(([^,)]+),\s*([^)]+)\)', r'(\1[\2] ?? \3)', s)
    # Note: single-arg .get(key) intentionally left as-is (ambiguous: dict vs HTTP client)

    # ── str.join ──────────────────────────────────────────────────
    s = re.sub(r'"(.*?)"\.join\(([^)]+)\)', r'\2.join("\1")', s)
    s = re.sub(r"'(.*?)'\.join\(([^)]+)\)", r"\2.join('\1')", s)

    # ── os module ─────────────────────────────────────────────────
    s = re.sub(
        r'os\.environ\.get\(["\'](\w+)["\'](?:,\s*([^)]+))?\)',
        lambda m: f'process.env.{m.group(1)}' + (f' ?? {m.group(2)}' if m.group(2) else ''),
        s)
    s = re.sub(r'os\.environ\[["\'](\w+)["\']\]', r'process.env.\1', s)
    s = re.sub(r'os\.path\.join\(',     'path.join(',      s)
    s = re.sub(r'os\.path\.exists\(',   'fs.existsSync(',  s)
    s = re.sub(r'os\.path\.dirname\(',  'path.dirname(',   s)
    s = re.sub(r'os\.path\.basename\(', 'path.basename(',  s)
    s = re.sub(r'os\.path\.abspath\(',  'path.resolve(',   s)
    s = re.sub(r'os\.makedirs\(',       'fs.mkdirSync(',   s)
    s = re.sub(r'os\.remove\(',         'fs.unlinkSync(',  s)
    s = re.sub(r'os\.listdir\(',        'fs.readdirSync(', s)

    # ── super().__init__(...) → super(...) ────────────────────────
    s = re.sub(
        r'super\(\)\.__init__\(([^)]*)\)',
        lambda m: f'super({convert_call_args(m.group(1))})', s)

    # ── lambda ────────────────────────────────────────────────────
    s = re.sub(
        r'\blambda\s+([\w,\s]+):\s*(.+)',
        lambda m: f'({m.group(1).strip()}) => {m.group(2).strip()}', s)

    # ── keyword-arg function calls ─────────────────────────────────
    s = _convert_calls(s)

    return s

# ══════════════════════════════════════════════════════════════
# Parameter-list cleanup
# ══════════════════════════════════════════════════════════════

def clean_params(raw: str) -> str:
    """Remove type annotations, 'self', convert */**. Return JS param string."""
    if not raw.strip():
        return ''
    parts = split_args(raw)
    result = []
    for p in parts:
        p = p.strip()
        if not p or p == 'self':
            continue
        if p.startswith('**'):
            name = p[2:].split(':')[0].split('=')[0].strip()
            result.append(f'...{name}')
            continue
        if p.startswith('*'):
            name = p[1:].split(':')[0].split('=')[0].strip()
            result.append(f'...{name}')
            continue
        # Remove type annotation up to '=' or end
        colon = None
        depth = 0
        for i, c in enumerate(p):
            if c in '([{':
                depth += 1
            elif c in ')]}':
                depth -= 1
            elif c == ':' and depth == 0:
                colon = i
                break
        if colon is not None:
            name_part = p[:colon].strip()
            rest = p[colon+1:].strip()
            eq = None
            depth = 0
            for i, c in enumerate(rest):
                if c in '([{':
                    depth += 1
                elif c in ')]}':
                    depth -= 1
                elif c == '=' and depth == 0:
                    eq = i
                    break
            if eq is not None:
                default = rest[eq+1:].strip()
                default = default.replace('None','null').replace('True','true').replace('False','false')
                p = f'{name_part} = {default}'
            else:
                p = name_part
        else:
            if '=' in p:
                idx = p.index('=')
                nm = p[:idx].strip()
                df = p[idx+1:].strip()
                df = df.replace('None','null').replace('True','true').replace('False','false')
                p = f'{nm} = {df}'
        if p:
            result.append(p)
    return ', '.join(result)

# ══════════════════════════════════════════════════════════════
# Import conversion
# ══════════════════════════════════════════════════════════════

def convert_import(s: str):
    """Return JS import string, or None if not an import line."""
    m = re.match(r'^from\s+([\w.]+)\s+import\s+(.+)$', s)
    if m:
        module = m.group(1).replace('.', '/')
        names  = m.group(2).strip()
        if names == '*':
            return f"import * as _{module.replace('/','_')} from '{module}';"
        parts  = [n.strip() for n in names.split(',')]
        mapped = []
        for p in parts:
            am = re.match(r'(\w+)\s+as\s+(\w+)', p)
            mapped.append(f'{am.group(1)} as {am.group(2)}' if am else p)
        return f"import {{ {', '.join(mapped)} }} from '{module}';"
    m = re.match(r'^import\s+([\w.]+)\s+as\s+(\w+)$', s)
    if m:
        return f"import {m.group(2)} from '{m.group(1).replace('.', '/')}';"
    m = re.match(r'^import\s+([\w.]+)$', s)
    if m:
        name = m.group(1).split('.')[0]
        return f"import {name} from '{m.group(1).replace('.', '/')}';"
    return None

# ══════════════════════════════════════════════════════════════
# Inline-comment stripper
# ══════════════════════════════════════════════════════════════

def strip_inline_comment(s: str):
    """Return (code, comment_str). comment_str is '' if no inline comment."""
    depth, in_str, sc = 0, False, ''
    for i, c in enumerate(s):
        if in_str:
            if c == '\\':
                continue
            if c == sc:
                in_str = False
        else:
            if c in ('"', "'"):
                in_str = True
                sc = c
            elif c in '([{':
                depth += 1
            elif c in ')]}':
                depth -= 1
            elif c == '#' and depth == 0:
                return s[:i].rstrip(), '  // ' + s[i+1:].strip()
    return s, ''

# ══════════════════════════════════════════════════════════════
# Block management helpers
# ══════════════════════════════════════════════════════════════

CONTINUATION_KW = frozenset(['elif', 'else', 'except', 'finally'])

def close_inner(stack: list, cur_ind: int, out: list):
    """Close all blocks STRICTLY deeper than cur_ind."""
    while stack and stack[-1][0] > cur_ind:
        ci, _ = stack.pop()
        out.append(js_ind(ci) + '}')

def close_blocks(stack: list, cur_ind: int, out: list):
    """Close all blocks at >= cur_ind."""
    while stack and stack[-1][0] >= cur_ind:
        ci, _ = stack.pop()
        out.append(js_ind(ci) + '}')

# ══════════════════════════════════════════════════════════════
# General statement converter (non-block lines)
# ══════════════════════════════════════════════════════════════

def convert_stmt(stripped: str, seen: set, py_ind: int) -> str:
    ind = js_ind(py_ind)
    code, cmt = strip_inline_comment(stripped)
    code = code.strip()
    if not code:
        return ''

    # tuple unpacking: a, b = expr  →  let [a, b] = expr
    m = re.match(r'^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*=(?!=)\s*(.+)$', code)
    if m:
        vars_raw = [v.strip() for v in m.group(1).split(',')]
        rhs = convert_expr(m.group(2))
        for v in vars_raw:
            seen.add(v)
        js_vars = '[' + ', '.join(vars_raw) + ']'
        return f'{ind}let {js_vars} = {rhs};{cmt}'

    # augmented assignment
    m = re.match(r'^(.+?)\s*(//=|\*\*=|\+=|-=|\*=|/=|%=|&=|\|=|\^=|<<=|>>=)\s*(.+)$', code)
    if m:
        lhs = convert_expr(m.group(1))
        op  = m.group(2)
        rhs = convert_expr(m.group(3))
        if op == '//=':
            stmt = f'{lhs} = Math.floor({lhs} / {rhs})'
        elif op == '**=':
            stmt = f'{lhs} = Math.pow({lhs}, {rhs})'
        else:
            stmt = f'{lhs} {op} {rhs}'
        return f'{ind}{stmt};{cmt}'

    # simple assignment:  LHS = RHS   (not == != <= >=)
    m = re.match(r'^([A-Za-z_][\w.]*(?:\[.*?\])?)\s*=(?![=>])\s*(.+)$', code)
    if m:
        lhs_raw = m.group(1)
        rhs_raw = m.group(2)
        lhs = convert_expr(lhs_raw)
        rhs = convert_expr(rhs_raw)
        base = lhs_raw.split('.')[0].split('[')[0]
        if '.' not in lhs_raw and '[' not in lhs_raw and base not in seen:
            seen.add(base)
            return f'{ind}let {lhs} = {rhs};{cmt}'
        return f'{ind}{lhs} = {rhs};{cmt}'

    # expression statement
    expr = convert_expr(code)
    return f'{ind}{expr};{cmt}'

# ══════════════════════════════════════════════════════════════
# Main converter
# ══════════════════════════════════════════════════════════════

def python_to_js(source: str) -> str:
    logical = join_multiline(source)
    out     = []
    stack   = []   # list of (py_indent, block_type)
    seen    = set()
    deco    = None  # pending decorator

    for line in logical:
        if not line.strip():
            out.append('')
            continue

        stripped = line.strip()
        py_ind   = indent_of(line)
        ind      = js_ind(py_ind)

        first = stripped.split('(')[0].split()[0] if stripped.split() else ''
        is_cont = first in CONTINUATION_KW

        # close blocks
        if is_cont:
            close_inner(stack, py_ind, out)
        else:
            close_blocks(stack, py_ind, out)

        # ── comment ─────────────────────────────────────────────────
        if stripped.startswith('#'):
            out.append(ind + '//' + stripped[1:])
            continue

        # ── triple-quoted docstring ──────────────────────────────────
        if stripped.startswith(('"""', "'''")):
            q    = '"""' if stripped.startswith('"""') else "'''"
            body = stripped[len(q):]
            if body.endswith(q):
                body = body[:-len(q)]
            body = body.strip()
            if '\n' in body:
                out.append(ind + '/**')
                for bl in body.split('\n'):
                    out.append(ind + ' * ' + bl.strip())
                out.append(ind + ' */')
            else:
                out.append(ind + f'/** {body} */')
            continue

        # ── decorator ────────────────────────────────────────────────
        if stripped.startswith('@'):
            name = stripped[1:].split('(')[0].strip()
            if name in ('staticmethod', 'classmethod', 'property', 'setter', 'getter'):
                deco = name
            else:
                out.append(ind + f'// @{stripped[1:]}')
            continue

        # ── import ──────────────────────────────────────────────────
        imp = convert_import(stripped)
        if imp is not None:
            for ln in imp.split('\n'):
                out.append(ind + ln)
            continue

        # ── class ───────────────────────────────────────────────────
        m = re.match(r'^class\s+(\w+)(?:\(([^)]*)\))?:', stripped)
        if m:
            cname       = m.group(1)
            parents_raw = (m.group(2) or '').strip()
            parents     = re.sub(r'\s*Generic\[.*?\]', '', parents_raw)
            parents     = re.sub(r'\bABC\b', '',       parents)
            parents     = re.sub(r'\bBaseModel\b', '', parents)
            parents     = parents.strip(', ').strip()
            if parents and parents != 'object':
                out.append(ind + f'class {cname} extends {parents} {{')
            else:
                out.append(ind + f'class {cname} {{')
            stack.append((py_ind, 'class'))
            seen = set()
            deco = None
            continue

        # ── if __name__ == '__main__' ────────────────────────────────
        if re.match(r'^if\s+__name__\s*==\s*["\']__main__["\']:', stripped):
            out.append(ind + '// Entry point')
            continue  # no block push; body executes at module level

        # ── async def ───────────────────────────────────────────────
        m = re.match(r'^async\s+def\s+(\w+)\s*\(([^)]*)\)(?:\s*->[^:]+)?:', stripped)
        if m:
            fname, prms = m.group(1), clean_params(m.group(2))
            in_cls      = stack and stack[-1][1] == 'class'
            prefix      = 'static ' if deco in ('staticmethod', 'classmethod') else ''
            if fname == '__init__':
                out.append(ind + f'constructor({prms}) {{')
            elif in_cls:
                out.append(ind + f'{prefix}async {fname}({prms}) {{')
            else:
                out.append(ind + f'async function {fname}({prms}) {{')
            stack.append((py_ind, 'function'))
            seen = set()
            deco = None
            continue

        # ── def ─────────────────────────────────────────────────────
        m = re.match(r'^def\s+(\w+)\s*\(([^)]*)\)(?:\s*->[^:]+)?:', stripped)
        if m:
            fname, prms = m.group(1), clean_params(m.group(2))
            in_cls      = stack and stack[-1][1] == 'class'
            prefix      = 'static ' if deco in ('staticmethod', 'classmethod') else ''
            if fname == '__init__':
                out.append(ind + f'constructor({prms}) {{')
            elif fname in ('__str__', '__repr__'):
                out.append(ind + 'toString() {')
            elif fname == '__len__':
                out.append(ind + 'get length() {')
            elif in_cls:
                if deco == 'property':
                    out.append(ind + f'get {fname}() {{')
                else:
                    out.append(ind + f'{prefix}{fname}({prms}) {{')
            else:
                out.append(ind + f'function {fname}({prms}) {{')
            stack.append((py_ind, 'function'))
            seen = set()
            deco = None
            continue

        # ── one-liner if: if cond: body ──────────────────────────
        m = re.match(r'^if\s+(.+?):\s+(.+)$', stripped)
        if m:
            cond = convert_expr(m.group(1))
            body = convert_stmt(m.group(2).strip(), seen, 0).strip().rstrip(';')
            out.append(ind + f'if ({cond}) {{ {body}; }}')
            continue

        # ── if ──────────────────────────────────────────────────────
        m = re.match(r'^if\s+(.+):', stripped)
        if m:
            out.append(ind + f'if ({convert_expr(m.group(1))}) {{')
            stack.append((py_ind, 'if'))
            continue

        # ── elif ─────────────────────────────────────────────────────
        m = re.match(r'^elif\s+(.+):', stripped)
        if m:
            out.append(ind + f'}} else if ({convert_expr(m.group(1))}) {{')
            continue

        # ── else ─────────────────────────────────────────────────────
        if stripped == 'else:':
            out.append(ind + '} else {')
            continue

        # ── for range ────────────────────────────────────────────────
        m = re.match(r'^for\s+(\w+)\s+in\s+range\((\d+)\):', stripped)
        if m:
            v, n = m.group(1), m.group(2)
            out.append(ind + f'for (let {v} = 0; {v} < {n}; {v}++) {{')
            stack.append((py_ind, 'for'))
            continue

        m = re.match(r'^for\s+(\w+)\s+in\s+range\((.+),\s*(.+)\):', stripped)
        if m:
            v, st, en = m.group(1), m.group(2).strip(), m.group(3).strip()
            out.append(ind + f'for (let {v} = {st}; {v} < {en}; {v}++) {{')
            stack.append((py_ind, 'for'))
            continue

        # ── for in ──────────────────────────────────────────────────
        m = re.match(r'^for\s+(.+)\s+in\s+(.+):', stripped)
        if m:
            var = m.group(1).strip()
            it  = convert_expr(m.group(2).strip())
            out.append(ind + f'for (const {var} of {it}) {{')
            stack.append((py_ind, 'for'))
            continue

        # ── while ────────────────────────────────────────────────────
        m = re.match(r'^while\s+(.+):', stripped)
        if m:
            out.append(ind + f'while ({convert_expr(m.group(1))}) {{')
            stack.append((py_ind, 'while'))
            continue

        # ── try ──────────────────────────────────────────────────────
        if stripped == 'try:':
            out.append(ind + 'try {')
            stack.append((py_ind, 'try'))
            continue

        # ── except ───────────────────────────────────────────────────
        m = re.match(r'^except(?:\s+\S+?)(?:\s+as\s+(\w+))?:', stripped)
        if not m:
            m = re.match(r'^except:', stripped)
        err = (m.group(1) if m and m.lastindex and m.group(1) else 'e') if m else 'e'
        if stripped.startswith('except'):
            out.append(ind + f'}} catch ({err}) {{')
            continue

        # ── finally ──────────────────────────────────────────────────
        if stripped == 'finally:':
            out.append(ind + '} finally {')
            continue

        # ── with ... as ... ──────────────────────────────────────────
        m = re.match(r'^with\s+(.+?)\s+as\s+(\w+):', stripped)
        if m:
            out.append(ind + f'// with {convert_expr(m.group(1))} as {m.group(2)}')
            stack.append((py_ind, 'with'))
            out.append(ind + '{')
            continue
        m = re.match(r'^with\s+(.+):', stripped)
        if m:
            out.append(ind + f'// with {convert_expr(m.group(1))}')
            stack.append((py_ind, 'with'))
            out.append(ind + '{')
            continue

        # ── pass ────────────────────────────────────────────────────
        if stripped == 'pass':
            out.append(ind + '// pass')
            continue

        # ── break / continue ─────────────────────────────────────────
        if stripped in ('break', 'continue'):
            out.append(ind + stripped + ';')
            continue

        # ── return ───────────────────────────────────────────────────
        m = re.match(r'^return(?:\s+(.+))?$', stripped)
        if m:
            val = convert_expr(m.group(1) or '')
            out.append(ind + (f'return {val};' if val else 'return;'))
            continue

        # ── yield ────────────────────────────────────────────────────
        m = re.match(r'^yield\s+(.*)', stripped)
        if m:
            out.append(ind + f'yield {convert_expr(m.group(1))};')
            continue

        # ── raise ────────────────────────────────────────────────────
        m = re.match(r'^raise\s+(\w+)(?:\(([^)]*)\))?', stripped)
        if m:
            etype = m.group(1)
            eargs = convert_expr(m.group(2) or '')
            out.append(ind + f'throw new Error({eargs});  // {etype}')
            continue
        if stripped == 'raise':
            out.append(ind + 'throw e;')
            continue

        # ── assert ───────────────────────────────────────────────────
        m = re.match(r'^assert\s+(.+)', stripped)
        if m:
            out.append(ind + f'console.assert({convert_expr(m.group(1))});')
            continue

        # ── del ──────────────────────────────────────────────────────
        m = re.match(r'^del\s+(.+)', stripped)
        if m:
            out.append(ind + f'delete {convert_expr(m.group(1))};')
            continue

        # ── generic statement ────────────────────────────────────────
        result = convert_stmt(stripped, seen, py_ind)
        if result:
            out.append(result)

    # close any remaining open blocks
    while stack:
        ci, _ = stack.pop()
        out.append(js_ind(ci) + '}')

    return '\n'.join(out)

# ══════════════════════════════════════════════════════════════
# File-level driver
# ══════════════════════════════════════════════════════════════

def convert_file(py_path: str, js_path: str):
    with open(py_path, 'r', encoding='utf-8', errors='replace') as f:
        source = f.read()
    js = python_to_js(source)
    os.makedirs(os.path.dirname(js_path) or '.', exist_ok=True)
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(js)

def main():
    base   = os.path.dirname(os.path.abspath(__file__))
    src    = os.path.join(base, 'code')
    dst    = os.path.join(base, 'codejs')
    ok, err = 0, 0
    for dirpath, dirnames, filenames in os.walk(src):
        dirnames[:] = [d for d in dirnames if d != '__pycache__']
        for fn in filenames:
            if not fn.endswith('.py'):
                continue
            py   = os.path.join(dirpath, fn)
            rel  = os.path.relpath(py, src)
            js   = os.path.join(dst, os.path.dirname(rel),
                                os.path.splitext(fn)[0] + '.js')
            try:
                convert_file(py, js)
                print(f'  OK  {rel}')
                ok += 1
            except Exception as e:
                import traceback
                print(f'  ERR {rel}: {e}', file=sys.stderr)
                traceback.print_exc(file=sys.stderr)
                err += 1
    print(f'\nDone: {ok} converted, {err} errors.')

if __name__ == '__main__':
    main()
