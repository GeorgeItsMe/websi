// Минимальный клиент Chrome DevTools Protocol без зависимостей (WebSocket встроен в Node 22+).
// Запускает обычный видимый Chrome с отдельным профилем: карты видят настоящий браузер,
// а если покажут капчу — её решает человек в этом же окне.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';

const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ profile, port = 9333 } = {}) {
  const base = `http://127.0.0.1:${port}`;
  const alive = async () => { try { return (await fetch(base + '/json/version', { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; } };
  let child = null;
  if (!await alive()) {
    const bin = CHROME.find(p => fs.existsSync(p));
    if (!bin) throw new Error('Chrome не найден. Укажи путь в CHROME_PATH.');
    fs.mkdirSync(profile, { recursive: true });
    child = spawn(bin, [`--remote-debugging-port=${port}`, `--user-data-dir=${path.resolve(profile)}`, '--no-first-run',
      '--no-default-browser-check', '--window-size=1400,900', '--lang=ru-RU', 'about:blank'], { stdio: 'ignore', detached: true });
    child.unref();
    for (let i = 0; i < 40 && !await alive(); i++) await sleep(250);
    if (!await alive()) throw new Error('Chrome не запустился');
  }
  const t = await (await fetch(base + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('CDP: нет соединения')); });
  let seq = 0; const wait = new Map(); const subs = new Set();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (w) m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
    else for (const f of subs) f(m);
  };
  const send = (method, params = {}) => new Promise((ok, bad) => { const id = ++seq; wait.set(id, { ok, bad }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Network.enable', { maxResourceBufferSize: 50_000_000, maxTotalBufferSize: 200_000_000 }); await send('Runtime.enable');

  const page = {
    send, sleep,
    // Возвращает false, если страница не загрузилась за timeout (загрузку при этом останавливаем).
    async goto(url, waitMs = 4000, timeout = 30_000) {
      let f; const loaded = new Promise(ok => { f = m => { if (m.method === 'Page.loadEventFired') ok(true); }; subs.add(f); });
      const nav = send('Page.navigate', { url }).then(r => (r.errorText ? 'error' : loaded));
      const res = await Promise.race([nav, sleep(timeout).then(() => 'timeout')]).catch(() => 'error');
      subs.delete(f);
      if (res === 'timeout') { await Promise.race([send('Page.stopLoading'), sleep(2000)]).catch(() => {}); return false; }
      await sleep(waitMs);
      return res === true;
    },
    async eval(expression) {
      const r = await Promise.race([send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }), sleep(30_000).then(() => { throw new Error('eval: timeout'); })]);
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    url: () => page.eval('location.href'),
    html: () => page.eval('document.documentElement.outerHTML'),
    // Собирает JSON-ответы, чей URL проходит фильтр. Возвращает { items, stop }.
    capture(match) {
      const items = [], pending = new Map();
      const f = async m => {
        if (m.method === 'Network.responseReceived' && match(m.params.response.url)) pending.set(m.params.requestId, m.params.response);
        if (m.method === 'Network.loadingFinished' && pending.has(m.params.requestId)) {
          const resp = pending.get(m.params.requestId); pending.delete(m.params.requestId);
          try {
            const b = await send('Network.getResponseBody', { requestId: m.params.requestId });
            const text = b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body;
            // Не всё, что отдают карты, — чистый JSON (у Google перед ним защитная строка): тогда отдаём текст как есть.
            let body = null; try { body = JSON.parse(text); } catch {}
            items.push(body === null ? { url: resp.url, status: resp.status, body, text } : { url: resp.url, status: resp.status, body });
          } catch {}
        }
      };
      subs.add(f);
      return { items, stop: () => subs.delete(f) };
    },
    async close() { try { await fetch(`${base}/json/close/${t.id}`); } catch {} ws.close(); },
  };
  return page;
}
