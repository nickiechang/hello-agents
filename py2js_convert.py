#!/usr/bin/env python3
"""
Python to JavaScript converter for hello-agents code directory.
Converts all .py files in code/ to .js files in codejs/ maintaining directory structure.
"""

import os
import re
import sys

# ─────────────────────────────────────────────────────────────
# Conversion helpers
# ─────────────────────────────────────────────────────────────

def convert_fstring(m):
    """Convert f-string content: replace {expr} with ${expr}."""
    s = m.group(0)
    quote_char = s[1]  # character after the 'f'
    inner = s[2:-1]    # strip f" ... "
    # replace { } with ${ }
    inner = re.sub(r'\{([^{}]+)\}', r'${\1}', inner)
    return '`' + inner + '`'


def convert_imports(line):
    """Convert Python import statements to JS."""
    # from X import Y, Z  → import { Y, Z } from 'X';
    m = re.match(r'^from\s+([\w.]+)\s+import\s+(.+)$', line)
    if m:
        module = m.group(1).replace('.', '/')
        names = m.group(2).strip()
        if names == '*':
            return f"import * as _{module.replace('/', '_')} from '{module}';"
        # handle 'as' aliases: Y as Z
        parts = [n.strip() for n in names.split(',')]
        mapped = []
        for p in parts:
            alias_m = re.match(r'(\w+)\s+as\s+(\w+)', p)
            if alias_m:
                mapped.append(f'{alias_m.group(1)} as {alias_m.group(2)}')
            else:
                mapped.append(p)
        return f"import {{ {', '.join(mapped)} }} from '{module}';"

    # import X as Y  → import X as Y from 'X';  (named default)
    m = re.match(r'^import\s+([\w.]+)\s+as\s+(\w+)$', line)
    if m:
        module = m.group(1).replace('.', '/')
        alias = m.group(2)
        return f"import {alias} from '{module}';"

    # import X  → import X from 'X';
    m = re.match(r'^import\s+([\w.]+)$', line)
    if m:
        module = m.group(1).replace('.', '/')
        name = m.group(1).split('.')[0]
        return f"import {name} from '{module}';"

    # import X, Y  → import X from 'X'; import Y from 'Y';
    m = re.match(r'^import\s+([\w.,\s]+)$', line)
    if m:
        modules = [mod.strip() for mod in m.group(1).split(',')]
        lines = []
        for mod in modules:
            name = mod.split('.')[0]
            path = mod.replace('.', '/')
            lines.append(f"import {name} from '{path}';")
        return '\n'.join(lines)

    return None  # not an import line


def python_to_js(source: str) -> str:
    lines = source.split('\n')
    out = []
    i = 0
    indent_stack = []  # tracks open braces that need closing

    def get_indent(l):
        return len(l) - len(l.lstrip())

    # ── pre-pass: collapse multi-line strings into single logical lines ──
    # (simple: we'll handle triple-quoted strings as block comments)

    # ── main line-by-line pass ──
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        indent = get_indent(line)
        js_indent = '  ' * (indent // 4) if indent >= 4 else ' ' * indent

        # ── blank line ──
        if stripped == '':
            out.append('')
            i += 1
            continue

        # ── triple-quoted docstrings / multi-line strings ──
        if stripped.startswith('"""') or stripped.startswith("'''"):
            q = '"""' if stripped.startswith('"""') else "'''"
            # single-line triple quoted
            rest = stripped[3:]
            if rest.endswith(q) and len(rest) > len(q):
                out.append(js_indent + '/** ' + rest[:-3] + ' */')
                i += 1
                continue
            # multi-line
            block = [rest]
            i += 1
            while i < len(lines):
                l = lines[i]
                if q in l:
                    block.append(l[:l.index(q)])
                    i += 1
                    break
                block.append(l)
                i += 1
            comment_body = '\n'.join(block).strip()
            out.append(js_indent + '/**')
            for cl in comment_body.split('\n'):
                out.append(js_indent + ' * ' + cl)
            out.append(js_indent + ' */')
            continue

        # ── single-line comments ──
        if stripped.startswith('#'):
            out.append(js_indent + '//' + stripped[1:])
            i += 1
            continue

        # ── inline comment on a code line ──
        # (handled below after the line transformation)

        # ── imports ──
        imp = convert_imports(stripped)
        if imp is not None:
            for imp_line in imp.split('\n'):
                out.append(js_indent + imp_line)
            i += 1
            continue

        # ── type alias / TypeVar ──
        if re.match(r'^[A-Z]\w*\s*=\s*TypeVar', stripped) or \
           re.match(r'^[A-Z]\w*\s*=\s*Type\[', stripped):
            out.append(js_indent + '// ' + stripped)
            i += 1
            continue

        # ── class definition ──
        m = re.match(r'^class\s+(\w+)(\(([^)]*)\))?:', stripped)
        if m:
            cname = m.group(1)
            parents = m.group(3) or ''
            # strip type params like Generic[T]
            parents = re.sub(r'\s*Generic\[.*?\]', '', parents).strip(', ')
            if parents and parents != 'object':
                out.append(js_indent + f'class {cname} extends {parents} {{')
            else:
                out.append(js_indent + f'class {cname} {{')
            i += 1
            continue

        # ── __init__ → constructor ──
        m = re.match(r'^def\s+__init__\s*\(self(?:,\s*([^)]*))?\)\s*(?:->.*)?:', stripped)
        if m:
            params = m.group(1) or ''
            params = clean_params(params)
            out.append(js_indent + f'constructor({params}) {{')
            i += 1
            continue

        # ── async def ──
        m = re.match(r'^async\s+def\s+(\w+)\s*\(([^)]*)\)\s*(?:->.*)?:', stripped)
        if m:
            fname = m.group(1)
            params = m.group(2)
            params = clean_params(params)
            out.append(js_indent + f'async {fname}({params}) {{')
            i += 1
            continue

        # ── def ──
        m = re.match(r'^def\s+(\w+)\s*\(([^)]*)\)\s*(?:->.*)?:', stripped)
        if m:
            fname = m.group(1)
            params = m.group(2)
            params = clean_params(params)
            out.append(js_indent + f'function {fname}({params}) {{')
            i += 1
            continue

        # ── if __name__ == '__main__': ──
        if stripped == "if __name__ == '__main__':" or stripped == 'if __name__ == "__main__":':
            out.append(js_indent + '// main')
            i += 1
            continue

        # ── if / elif / else ──
        m = re.match(r'^if\s+(.+):', stripped)
        if m:
            cond = convert_condition(m.group(1))
            out.append(js_indent + f'if ({cond}) {{')
            i += 1
            continue

        m = re.match(r'^elif\s+(.+):', stripped)
        if m:
            cond = convert_condition(m.group(1))
            out.append(js_indent + f'}} else if ({cond}) {{')
            i += 1
            continue

        if stripped == 'else:':
            out.append(js_indent + '} else {')
            i += 1
            continue

        # ── for loops ──
        m = re.match(r'^for\s+(\w+)\s+in\s+range\((\d+)\):', stripped)
        if m:
            var, n = m.group(1), m.group(2)
            out.append(js_indent + f'for (let {var} = 0; {var} < {n}; {var}++) {{')
            i += 1
            continue

        m = re.match(r'^for\s+(\w+)\s+in\s+range\((\w+),\s*(\w+)\):', stripped)
        if m:
            var, start, end = m.group(1), m.group(2), m.group(3)
            out.append(js_indent + f'for (let {var} = {start}; {var} < {end}; {var}++) {{')
            i += 1
            continue

        m = re.match(r'^for\s+(\w+)\s+in\s+(.+):', stripped)
        if m:
            var, iterable = m.group(1), m.group(2)
            iterable = convert_expr(iterable)
            out.append(js_indent + f'for (const {var} of {iterable}) {{')
            i += 1
            continue

        # ── while loop ──
        m = re.match(r'^while\s+(.+):', stripped)
        if m:
            cond = convert_condition(m.group(1))
            out.append(js_indent + f'while ({cond}) {{')
            i += 1
            continue

        # ── with statement ──
        m = re.match(r'^with\s+(.+)\s+as\s+(\w+):', stripped)
        if m:
            expr, alias = convert_expr(m.group(1)), m.group(2)
            out.append(js_indent + f'const {alias} = {expr}; // with-block')
            out.append(js_indent + '{')
            i += 1
            continue

        m = re.match(r'^with\s+(.+):', stripped)
        if m:
            out.append(js_indent + '{ // with-block')
            i += 1
            continue

        # ── try / except / finally ──
        if stripped == 'try:':
            out.append(js_indent + 'try {')
            i += 1
            continue

        m = re.match(r'^except\s+(.+)\s+as\s+(\w+):', stripped)
        if m:
            out.append(js_indent + f'}} catch ({m.group(2)}) {{')
            i += 1
            continue

        m = re.match(r'^except\s+(.+):', stripped)
        if m:
            out.append(js_indent + '} catch (e) {')
            i += 1
            continue

        if stripped == 'except:':
            out.append(js_indent + '} catch (e) {')
            i += 1
            continue

        if stripped == 'finally:':
            out.append(js_indent + '} finally {')
            i += 1
            continue

        # ── raise ──
        m = re.match(r'^raise\s+(\w+)\((.*)?\)', stripped)
        if m:
            etype, eargs = m.group(1), m.group(2)
            eargs = convert_expr(eargs)
            out.append(js_indent + f'throw new Error({eargs});  // {etype}')
            i += 1
            continue

        if stripped == 'raise':
            out.append(js_indent + 'throw e;')
            i += 1
            continue

        # ── return ──
        m = re.match(r'^return\s*(.*)', stripped)
        if m:
            val = convert_expr(m.group(1)) if m.group(1) else ''
            out.append(js_indent + f'return {val};')
            i += 1
            continue

        # ── yield ──
        m = re.match(r'^yield\s+(.*)', stripped)
        if m:
            val = convert_expr(m.group(1))
            out.append(js_indent + f'yield {val};')
            i += 1
            continue

        # ── pass ──
        if stripped == 'pass':
            out.append(js_indent + '// pass')
            i += 1
            continue

        # ── break / continue ──
        if stripped in ('break', 'continue'):
            out.append(js_indent + stripped + ';')
            i += 1
            continue

        # ── assert ──
        m = re.match(r'^assert\s+(.+)', stripped)
        if m:
            out.append(js_indent + f'console.assert({convert_expr(m.group(1))});')
            i += 1
            continue

        # ── del ──
        m = re.match(r'^del\s+(.+)', stripped)
        if m:
            out.append(js_indent + f'delete {convert_expr(m.group(1))};')
            i += 1
            continue

        # ── variable assignment with type annotation (x: Type = val) ──
        m = re.match(r'^(\w+)\s*:\s*[\w\[\], |]+\s*=\s*(.+)', stripped)
        if m:
            varname = m.group(1)
            val = convert_expr(m.group(2))
            out.append(js_indent + f'let {varname} = {val};')
            i += 1
            continue

        # ── augmented assignment ──
        m = re.match(r'^(.+?)\s*(\+=|-=|\*=|/=|//=|%=|\*\*=|&=|\|=|\^=|<<=|>>=)\s*(.+)', stripped)
        if m:
            lhs = convert_expr(m.group(1))
            op = m.group(2)
            rhs = convert_expr(m.group(3))
            if op == '//=':
                out.append(js_indent + f'{lhs} = Math.floor({lhs} / {rhs});')
            elif op == '**=':
                out.append(js_indent + f'{lhs} = Math.pow({lhs}, {rhs});')
            else:
                out.append(js_indent + f'{lhs} {op} {rhs};')
            i += 1
            continue

        # ── simple assignment ──
        m = re.match(r'^(.+?)\s*=\s*(.+)', stripped)
        if m and not re.match(r'^[=!<>]=', stripped) and '==' not in stripped[:stripped.index('=')+2] if '=' in stripped else False:
            # handled below in convert_expr
            pass

        # ── generic expression / statement ──
        converted = convert_expr(stripped)
        # add semicolons to statements (not to block starters)
        if converted and not converted.endswith(('{', '}', '//', '*/')):
            converted += ';'
        out.append(js_indent + converted)
        i += 1

    return '\n'.join(out)


def clean_params(params: str) -> str:
    """Remove Python type annotations and self from parameter list."""
    if not params:
        return ''
    parts = [p.strip() for p in params.split(',')]
    result = []
    for p in parts:
        # remove self
        if p == 'self' or p.startswith('self'):
            continue
        # remove type annotation: name: Type = default  →  name = default
        # handle complex types like Dict[str, Any]
        p = re.sub(r':\s*[\w\[\], |.]+(?=\s*=|$)', '', p).strip()
        # default value conversions
        p = re.sub(r'=\s*None$', '= null', p)
        p = re.sub(r'=\s*True$', '= true', p)
        p = re.sub(r'=\s*False$', '= false', p)
        if p:
            result.append(p)
    return ', '.join(result)


def convert_condition(cond: str) -> str:
    """Convert Python condition to JS."""
    cond = convert_expr(cond)
    return cond


def convert_expr(expr: str) -> str:
    """Convert a Python expression to its JavaScript equivalent."""
    if not expr:
        return expr

    # f-strings: f"..." or f'...' (handle before other replacements)
    expr = re.sub(r'f"""(.*?)"""', lambda m: '`' + re.sub(r'\{([^{}]+)\}', r'${\1}', m.group(1)) + '`', expr, flags=re.DOTALL)
    expr = re.sub(r"f'''(.*?)'''", lambda m: '`' + re.sub(r'\{([^{}]+)\}', r'${\1}', m.group(1)) + '`', expr, flags=re.DOTALL)
    expr = re.sub(r'f"((?:[^"\\]|\\.)*)"', lambda m: '`' + re.sub(r'\{([^{}]+)\}', r'${\1}', m.group(1)) + '`', expr)
    expr = re.sub(r"f'((?:[^'\\]|\\.)*)'", lambda m: '`' + re.sub(r'\{([^{}]+)\}', r'${\1}', m.group(1)) + '`', expr)

    # boolean / None literals
    expr = re.sub(r'\bNone\b', 'null', expr)
    expr = re.sub(r'\bTrue\b', 'true', expr)
    expr = re.sub(r'\bFalse\b', 'false', expr)

    # not  →  !
    expr = re.sub(r'\bnot\s+', '!', expr)

    # and / or
    expr = re.sub(r'\band\b', '&&', expr)
    expr = re.sub(r'\bor\b', '||', expr)

    # is None / is not None
    expr = re.sub(r'\bis\s+None\b', '=== null', expr)
    expr = re.sub(r'\bis\s+not\s+None\b', '!== null', expr)

    # is / is not
    expr = re.sub(r'\bis\s+not\b', '!==', expr)
    expr = re.sub(r'\bis\b', '===', expr)

    # in / not in  (approximate)
    expr = re.sub(r'\bnot\s+in\b', 'not_in', expr)  # temp marker
    expr = re.sub(r'(.+?)\s+in\s+(.+)', lambda m: f'{m.group(2)}.includes({m.group(1)})', expr)
    expr = expr.replace('not_in', 'not in')  # restore (will be messy but recognizable)

    # floor division
    expr = re.sub(r'(.+?)\s*//\s*(.+)', lambda m: f'Math.floor({m.group(1).strip()} / {m.group(2).strip()})', expr)

    # power
    expr = re.sub(r'(.+?)\s*\*\*\s*(.+)', lambda m: f'Math.pow({m.group(1).strip()}, {m.group(2).strip()})', expr)

    # print(...)  →  console.log(...)
    expr = re.sub(r'\bprint\(', 'console.log(', expr)

    # len(x)  →  x.length  (simple single arg)
    expr = re.sub(r'\blen\((\w+)\)', r'\1.length', expr)

    # isinstance(x, Y)  →  x instanceof Y
    expr = re.sub(r'\bisinstance\((\w+),\s*(\w+)\)', r'\1 instanceof \2', expr)

    # type(x)  →  typeof x
    expr = re.sub(r'\btype\((\w+)\)', r'typeof \1', expr)

    # str(x)  →  String(x)
    expr = re.sub(r'\bstr\(', 'String(', expr)

    # int(x)  →  parseInt(x, 10)
    expr = re.sub(r'\bint\(([^)]+)\)', r'parseInt(\1, 10)', expr)

    # float(x)  →  parseFloat(x)
    expr = re.sub(r'\bfloat\(', 'parseFloat(', expr)

    # list(x)  →  Array.from(x)
    expr = re.sub(r'\blist\(', 'Array.from(', expr)

    # dict(...)  →  Object({...})
    expr = re.sub(r'\bdict\(', 'Object(', expr)

    # tuple(x)  →  Array.from(x)
    expr = re.sub(r'\btuple\(', 'Array.from(', expr)

    # set(x)  →  new Set(x)
    expr = re.sub(r'\bset\(', 'new Set(', expr)

    # sorted(x)  →  [...x].sort()
    expr = re.sub(r'\bsorted\((\w+)\)', r'[...\1].sort()', expr)

    # reversed(x)  →  [...x].reverse()
    expr = re.sub(r'\breversed\((\w+)\)', r'[...\1].reverse()', expr)

    # enumerate(x)  →  x.entries()
    expr = re.sub(r'\benumerate\((\w+)\)', r'\1.entries()', expr)

    # zip(a, b)  (no direct JS equivalent, mark it)
    # expr stays the same for zip

    # dict.items()  →  Object.entries(dict)
    expr = re.sub(r'(\w+)\.items\(\)', r'Object.entries(\1)', expr)

    # dict.keys()  →  Object.keys(dict)
    expr = re.sub(r'(\w+)\.keys\(\)', r'Object.keys(\1)', expr)

    # dict.values()  →  Object.values(dict)
    expr = re.sub(r'(\w+)\.values\(\)', r'Object.values(\1)', expr)

    # list.append(x)  →  list.push(x)
    expr = re.sub(r'\.append\(', '.push(', expr)

    # list.extend(x)  →  list.push(...x)
    expr = re.sub(r'\.extend\(([^)]+)\)', r'.push(...\1)', expr)

    # list.pop(0)  →  list.shift()  /  list.pop()
    expr = re.sub(r'\.pop\(0\)', '.shift()', expr)

    # str.split(x)  stays the same
    # str.strip()  →  str.trim()
    expr = re.sub(r'\.strip\(\)', '.trim()', expr)
    expr = re.sub(r'\.lstrip\(\)', '.trimStart()', expr)
    expr = re.sub(r'\.rstrip\(\)', '.trimEnd()', expr)

    # str.startswith  →  str.startsWith
    expr = re.sub(r'\.startswith\(', '.startsWith(', expr)

    # str.endswith  →  str.endsWith
    expr = re.sub(r'\.endswith\(', '.endsWith(', expr)

    # str.upper() / lower()  stays the same

    # str.replace(old, new)  stays the same in JS

    # str.join(list)  →  list.join(str)
    expr = re.sub(r'([\'"]\w*[\'"]|`[^`]*`)\.join\(([^)]+)\)', r'\2.join(\1)', expr)

    # os.environ.get(key)  →  process.env[key]
    expr = re.sub(r'os\.environ\.get\(["\'](\w+)["\'](?:,\s*([^)]+))?\)', 
                  lambda m: f'process.env.{m.group(1)}' + (f' || {m.group(2)}' if m.group(2) else ''),
                  expr)
    expr = re.sub(r'os\.environ\[["\'](\w+)["\']\]', r'process.env.\1', expr)

    # os.path.join  →  path.join
    expr = re.sub(r'os\.path\.join\(', 'path.join(', expr)
    expr = re.sub(r'os\.path\.exists\(', 'fs.existsSync(', expr)
    expr = re.sub(r'os\.path\.dirname\(', 'path.dirname(', expr)
    expr = re.sub(r'os\.path\.basename\(', 'path.basename(', expr)
    expr = re.sub(r'os\.path\.abspath\(', 'path.resolve(', expr)
    expr = re.sub(r'os\.makedirs\(', 'fs.mkdirSync(', expr)
    expr = re.sub(r'os\.remove\(', 'fs.unlinkSync(', expr)
    expr = re.sub(r'os\.listdir\(', 'fs.readdirSync(', expr)

    # open(file, mode) as f  (mark as comment)
    expr = re.sub(r'\bopen\(', '/* open( */', expr)

    # math functions
    expr = re.sub(r'\bmath\.', 'Math.', expr)
    expr = re.sub(r'\babs\(', 'Math.abs(', expr)
    expr = re.sub(r'\bmax\(', 'Math.max(', expr)
    expr = re.sub(r'\bmin\(', 'Math.min(', expr)
    expr = re.sub(r'\bround\(', 'Math.round(', expr)
    expr = re.sub(r'\bsum\(([^)]+)\)', r'\1.reduce((a,b)=>a+b,0)', expr)

    # range(n) standalone
    expr = re.sub(r'\brange\((\d+)\)', r'[...Array(\1).keys()]', expr)

    # any() / all()
    expr = re.sub(r'\bany\(([^)]+)\)', r'\1.some(Boolean)', expr)
    expr = re.sub(r'\ball\(([^)]+)\)', r'\1.every(Boolean)', expr)

    # self. → this.
    expr = re.sub(r'\bself\.', 'this.', expr)

    # lambda  →  arrow function
    expr = re.sub(r'\blambda\s+([\w,\s]+):\s*(.+)', lambda m: f'({m.group(1).strip()}) => {m.group(2).strip()}', expr)

    # dict.get(key, default)  →  dict[key] ?? default
    expr = re.sub(r'(\w+)\.get\(([^,)]+),\s*([^)]+)\)', r'(\1[\2] ?? \3)', expr)
    expr = re.sub(r'(\w+)\.get\(([^)]+)\)', r'\1[\2]', expr)

    # super().__init__  →  super()
    expr = re.sub(r'\bsuper\(\)\.__init__\(([^)]*)\)', r'super(\1)', expr)

    # assignment with let/const (simple heuristic: bare name = value)
    # This is tricky in post-processing; skip for now - handled in main loop

    # inline comment  # ...  (at end of expression)
    expr = re.sub(r'\s+#\s*(.*)', r'  // \1', expr)

    return expr


# ─────────────────────────────────────────────────────────────
# File-level conversion
# ─────────────────────────────────────────────────────────────

def add_let_const(js_code: str) -> str:
    """
    Post-process: add 'let' to bare assignments that look like
    new variable declarations (rough heuristic).
    """
    lines = js_code.split('\n')
    seen = set()
    result = []
    for line in lines:
        stripped = line.strip()
        # bare assignment: identifier = value; (not compound, not class/func)
        m = re.match(r'^(\s*)([A-Za-z_]\w*)\s*=\s*(.+);$', line)
        if m and not re.search(r'(class|function|if|while|for|==>|=>|===|!==)', line):
            indent_s, varname, val = m.group(1), m.group(2), m.group(3)
            if varname not in seen and not line.strip().startswith('//'):
                seen.add(varname)
                line = f'{indent_s}let {varname} = {val};'
        result.append(line)
    return '\n'.join(result)


def convert_file(py_path: str, js_path: str):
    with open(py_path, 'r', encoding='utf-8', errors='replace') as f:
        source = f.read()

    js = python_to_js(source)
    js = add_let_const(js)

    # ensure directory exists
    os.makedirs(os.path.dirname(js_path), exist_ok=True)
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(js)


# ─────────────────────────────────────────────────────────────
# Main: walk code/ and convert to codejs/
# ─────────────────────────────────────────────────────────────

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    src_root = os.path.join(base_dir, 'code')
    dst_root = os.path.join(base_dir, 'codejs')

    converted = 0
    errors = 0

    for dirpath, dirnames, filenames in os.walk(src_root):
        # skip __pycache__
        dirnames[:] = [d for d in dirnames if d != '__pycache__']

        for filename in filenames:
            if not filename.endswith('.py'):
                continue

            py_path = os.path.join(dirpath, filename)
            rel = os.path.relpath(py_path, src_root)
            js_name = os.path.splitext(filename)[0] + '.js'
            js_path = os.path.join(dst_root, os.path.dirname(rel), js_name)

            try:
                convert_file(py_path, js_path)
                print(f'  OK  {rel}  →  {os.path.relpath(js_path, base_dir)}')
                converted += 1
            except Exception as e:
                print(f'  ERR {rel}: {e}', file=sys.stderr)
                errors += 1

    print(f'\nDone: {converted} converted, {errors} errors.')


if __name__ == '__main__':
    main()
