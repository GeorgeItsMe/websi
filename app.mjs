#!/usr/bin/env node
// Запуск кабинета: node app.mjs [--open] [--port 4400]
import { spawn } from 'node:child_process';
import { start } from './pipeline/server.mjs';
const args = process.argv.slice(2); const pi = args.indexOf('--port');
if (args.includes('--help') || args.includes('-h')) { console.log('Usage: node app.mjs [--open] [--port 4400]\n  --open   open the app in the default browser\n  --port   port of the app; built sites are served from the next port'); process.exit(0); }
try {
  const { url, sitesUrl } = await start(pi >= 0 ? { port: +args[pi + 1] } : {});
  console.log(`websi is running: ${url}\nBuilt sites are served from ${sitesUrl} (a separate port, so their scripts cannot reach the app).\nPress Ctrl+C to stop.`);
  if (args.includes('--open')) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open', process.platform === 'win32' ? ['/c', 'start', url] : [url], { stdio: 'ignore', detached: true }).unref();
} catch (e) {
  console.error(e.code === 'EADDRINUSE' ? 'The port is busy: websi is already running, or pick another port: node app.mjs --port 4410' : e.message);
  process.exit(1);
}
