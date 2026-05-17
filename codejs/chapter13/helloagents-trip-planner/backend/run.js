/** 启动脚本 */

import uvicorn from 'uvicorn';
import { get_settings } from 'app/config';

// Entry point
  let settings = get_settings();

  uvicorn.run("app.api.main:app", { host: settings.host, port: settings.port, reload: true, log_level: settings.log_level.toLowerCase() });

