// Этап 2: статус сайта компании.
// classify(urls) -> { status, reasons[], confidence, checked[], social[] }
// status: no_site | social_only | dead | outdated | ok | unknown
import dns from 'node:dns/promises';
import { hostKind, baseDomain } from './hosts.mjs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const TLS_CODES = new Set(['CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'UNABLE_TO_GET_ISSUER_CERT',
  'ERR_TLS_CERT_ALTNAME_INVALID', 'CERT_NOT_YET_VALID', 'ERR_SSL_WRONG_VERSION_NUMBER',
  'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', 'ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE', 'EPROTO']);
const MAX_BODY = 600_000;

// Заглушки хостеров, регистраторов и парковок. Ищем в видимом тексте и <title>.
export const PARKED = [
  /домен\s+(?:\S+\s+)?(?:припаркован|продаётся|продается|выставлен на продажу|свободен|не привязан|не делегирован)/i,
  /срок\s+(?:регистрации|действия)\s+домена\s+(?:\S+\s+)?(?:ист[её]к|закончился|законч)/i,
  /(?:купить|приобрести)\s+(?:этот\s+)?домен/i,
  /этот\s+домен\s+(?:продаётся|продается|можно купить|зарегистрирован)/i,
  /сайт\s+(?:временно\s+)?(?:заблокирован|отключ[её]н|не настроен|недоступен|находится в разработке|на реконструкции|закрыт)/i,
  /(?:хостинг|аккаунт|услуга)\s+(?:\S+\s+)?(?:заблокирован|приостановлен|отключ[её]н|не оплачен)/i,
  /(?:сайт|страница)\s+(?:скоро\s+)?(?:откроется|появится|будет доступен)/i,
  /(?:здесь|тут)\s+скоро\s+будет\s+(?:новый\s+)?сайт/i,
  /для\s+этого\s+домена\s+(?:ещё\s+)?не\s+создан\s+сайт/i,
  /welcome to nginx|apache2? (?:ubuntu |debian )?default page|it works!|test page for the/i,
  /account (?:has been )?suspended|this domain (?:is|may be) for sale|domain (?:has )?expired|buy this domain|parked (?:free|domain)|domain parking/i,
  /index of \//i, /default web site page|site not found|сайт не найден|no such app/i,
  /under construction|coming soon/i,
];

const strip = html => html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

// Признаки по уже скачанной странице. Чистая функция — покрыта тестами.
export function analyzeHtml(html, { now = new Date(), lastModified = null, charset = '' } = {}) {
  const text = strip(html);
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim();
  const out = { title, textLength: text.length, dead: [], outdated: [] };
  const scripts = (html.match(/<script\b/gi) || []).length;
  const hay = (title + ' ' + text).slice(0, 4000);
  // Заглушка — короткая страница. На большом живом сайте те же слова могут встретиться в тексте.
  if (text.length < 1500) {
    const hit = PARKED.find(re => re.test(hay));
    if (hit) out.dead.push('parked:' + (hay.match(hit)?.[0] || '').toLowerCase().slice(0, 60));
  }
  if (text.length < 60 && scripts < 3 && !/<(?:frameset|iframe)\b/i.test(html) && !/http-equiv=["']?refresh/i.test(html))
    out.dead.push('empty_page');
  if (!/<meta[^>]+name=["']?viewport/i.test(html)) out.outdated.push('no_mobile_viewport');
  const year = now.getFullYear();
  const years = [...text.slice(-3000).matchAll(/(?:©|&copy;|\(c\)|copyright)[^0-9]{0,40}((?:19|20)\d{2})(?:\s*[-–—]\s*((?:19|20)\d{2}))?/gi)]
    .map(m => +(m[2] || m[1])).filter(y => y <= year);
  if (years.length && Math.max(...years) <= year - 4) out.outdated.push('copyright_' + Math.max(...years));
  if (/<(?:frameset|marquee|font)\b|\.swf\b|<embed[^>]+flash/i.test(html)) out.outdated.push('legacy_markup');
  if (/windows-1251|koi8/i.test(charset + ' ' + (html.slice(0, 2000).match(/charset=["']?([\w-]+)/i)?.[1] || ''))) out.outdated.push('legacy_charset');
  if (/jquery[-./]1\.\d/i.test(html)) out.outdated.push('jquery_1x');
  if (lastModified && !isNaN(+new Date(lastModified)) && (now - new Date(lastModified)) / 31_557_600_000 > 4)
    out.outdated.push('last_modified_' + new Date(lastModified).getFullYear());
  return out;
}

const errCode = e => (e?.name === 'TimeoutError' || e?.name === 'AbortError' || e?.cause?.code === 'UND_ERR_CONNECT_TIMEOUT') ? 'TIMEOUT' : e?.cause?.code || e?.code || e?.cause?.name || e?.name || 'ERROR';

const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

async function get(url, timeout, ua = UA) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeout),
    headers: { 'User-Agent': ua, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'ru-RU,ru;q=0.9' } });
  const reader = res.body?.getReader(); const chunks = []; let n = 0;
  if (reader) for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); n += value.length;
    if (n > MAX_BODY) { reader.cancel().catch(() => {}); break; }
  }
  const buf = Buffer.concat(chunks);
  const ct = res.headers.get('content-type') || '';
  let charset = ct.match(/charset=([\w-]+)/i)?.[1] || buf.subarray(0, 2000).toString('latin1').match(/charset=["']?([\w-]+)/i)?.[1] || 'utf-8';
  let html; try { html = new TextDecoder(charset).decode(buf); } catch { html = buf.toString('utf8'); charset = 'utf-8'; }
  return { status: res.status, finalUrl: res.url, html, charset, lastModified: res.headers.get('last-modified'), server: res.headers.get('server') || '' };
}

// Проверка одного собственного URL.
export async function checkUrl(raw, { timeout = 12_000, now = new Date() } = {}) {
  const r = { url: raw, status: 'unknown', reasons: [], confidence: 'high' };
  let u; try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'http://' + raw); } catch { return { ...r, status: 'dead', reasons: ['bad_url'] }; }
  const host = u.hostname;                       // IDN уже в punycode
  try { await dns.lookup(host); }
  catch (e) {
    if (['ENOTFOUND', 'EAI_NONAME', 'ENODATA'].includes(e.code)) return { ...r, status: 'dead', reasons: ['dns_not_found'] };
    return { ...r, reasons: ['dns_error:' + e.code], confidence: 'low' };
  }
  const tail = u.pathname + u.search;
  let page = null, tlsBad = null, httpsErr = null, httpErr = null;
  for (let attempt = 0; attempt < 2 && !page; attempt++) {
    try { page = await get('https://' + host + tail, timeout); page.https = true; }
    catch (e) { httpsErr = errCode(e); if (TLS_CODES.has(httpsErr)) tlsBad = httpsErr; }
    if (!page) try { page = await get('http://' + host + tail, timeout); page.https = page.finalUrl.startsWith('https:'); }
      catch (e) { httpErr = errCode(e); }
  }
  if (!page) {
    // Таймаут и сломанный сертификат — не доказательство: так же выглядят гео-блок и анти-бот.
    // Такие случаи помечаем recheck и перепроверяем в настоящем браузере (recheckInBrowser).
    const soft = [httpsErr, httpErr].every(c => c === 'TIMEOUT' || TLS_CODES.has(c));
    return { ...r, status: soft ? 'unknown' : 'dead', reasons: ['unreachable:' + httpsErr + '/' + httpErr], confidence: soft ? 'low' : 'high', recheck: soft };
  }
  Object.assign(r, { finalUrl: page.finalUrl, http: page.status });
  const fhost = new URL(page.finalUrl).hostname;
  if (baseDomain(fhost) !== baseDomain(host)) {
    const kind = hostKind(fhost);
    if (kind === 'parking') return { ...r, status: 'dead', reasons: ['redirect_to_parking:' + fhost] };
    if (kind === 'social' || kind === 'aggregator') return { ...r, status: 'social_only', reasons: ['redirect_to_' + kind + ':' + fhost] };
    r.reasons.push('redirect_to:' + fhost);
  }
  const a = analyzeHtml(page.html, { now, lastModified: page.lastModified, charset: page.charset });
  r.title = a.title.slice(0, 120);
  if (page.status >= 400) {
    // Анти-бот и гео-блок — не доказательство, что сайт мёртв.
    const blocked = [401, 403, 429, 451].includes(page.status) || (page.status === 503 && /cloudflare|ddos-guard|qrator/i.test(page.server + page.html.slice(0, 3000)));
    if (blocked && !a.dead.some(x => x.startsWith('parked:'))) return { ...r, reasons: [...r.reasons, 'blocked_http_' + page.status], confidence: 'low', recheck: true };
    return { ...r, status: 'dead', reasons: [...r.reasons, 'http_' + page.status, ...a.dead] };
  }
  if (a.dead.length) return { ...r, status: 'dead', reasons: [...r.reasons, ...a.dead], confidence: a.dead[0] === 'empty_page' ? 'low' : 'high' };
  let out = [...a.outdated];
  if (out.includes('no_mobile_viewport')) {
    // Часть сайтов отдаёт мобильную версию только телефону (отдельный m.-домен или вёрстка по User-Agent).
    try {
      const m = await get(page.finalUrl, timeout, UA_MOBILE);
      if (m.status < 400 && /<meta[^>]+name=["']?viewport/i.test(m.html)) out = out.filter(x => x !== 'no_mobile_viewport');
    } catch {}
  }
  if (!page.https) out.unshift(tlsBad ? 'https_broken:' + tlsBad : 'no_https');
  // Устаревший: не открывается нормально на телефоне или по https, либо набралось два косвенных признака.
  return verdict(r, out);
}

function verdict(r, out) {
  const strong = out.some(x => /^(no_mobile_viewport|no_https|https_broken)/.test(x));
  r.reasons.push(...out);
  r.status = strong || out.length >= 2 ? 'outdated' : 'ok';
  return r;
}

// Вторая попытка для спорных случаев: открываем сайт в том же видимом Chrome, что и карты.
// Анти-бот браузер пропускает; если не открылось и там — сайт действительно недоступен с этого адреса.
export async function recheckInBrowser(page, c, { now = new Date() } = {}) {
  const first = c.reasons.join(', ');
  let u; try { u = new URL(/^https?:\/\//i.test(c.url) ? c.url : 'http://' + c.url); } catch { return c; }
  let ok = await page.goto(u.href, 2500, 15_000);
  let href = ok === false ? 'chrome-error://' : await page.url().catch(() => 'chrome-error://');
  if (href.startsWith('chrome-error:') && u.protocol === 'https:') {
    ok = await page.goto('http://' + u.host + u.pathname, 2500, 15_000);
    href = ok === false ? 'chrome-error://' : await page.url().catch(() => 'chrome-error://');
  }
  Object.assign(c, { reasons: [], recheck: false, viaBrowser: true });
  if (href.startsWith('chrome-error:')) {
    const code = ok === false ? 'ERR_TIMED_OUT' : await page.eval(`(document.querySelector('.error-code')||{}).textContent||''`).catch(() => '');
    const tls = /CERT|SSL/.test(code);
    // Сертификат Минцифры Chrome не признаёт, а Яндекс Браузер признаёт — сайт при этом живой.
    return Object.assign(c, tls ? { status: 'outdated', reasons: ['https_broken:' + code], confidence: 'low' }
      : { status: 'dead', reasons: ['browser:' + (code || 'не открылся'), 'до этого: ' + first], confidence: /TIMED_OUT/.test(code) ? 'low' : 'high' });
  }
  const html = await page.html();
  const a = analyzeHtml(html, { now });
  c.finalUrl = href; c.title = a.title.slice(0, 120);
  if (/just a moment|проверка браузера|ddos-guard|access denied|доступ ограничен|403 forbidden/i.test(a.title + ' ' + html.slice(0, 3000)) && a.textLength < 1500)
    return Object.assign(c, { status: 'unknown', reasons: ['blocked_in_browser'], confidence: 'low' });
  if (a.dead.length) return Object.assign(c, { status: 'dead', reasons: a.dead, confidence: a.dead[0] === 'empty_page' ? 'low' : 'high' });
  c.confidence = 'high';
  return verdict(c, [...(href.startsWith('https:') ? [] : ['no_https']), ...a.outdated]);
}

export const RANK = { ok: 5, outdated: 4, unknown: 3, dead: 2, social_only: 1 };
export const best = checked => checked.reduce((a, b) => (RANK[b.status] > RANK[a.status] ? b : a));

// Итог по компании: все ссылки из карточки -> один статус.
export async function classify(urls, opt = {}) {
  const own = [], social = [], builder = [];
  for (const raw of [...new Set((urls || []).filter(Boolean).map(s => s.trim()))]) {
    let host; try { host = new URL(/^https?:\/\//i.test(raw) ? raw : 'http://' + raw).hostname; } catch { continue; }
    const kind = hostKind(host);
    (kind === 'own' || kind === 'parking' ? own : kind === 'builder' ? builder : social).push(raw);
  }
  if (!own.length && !builder.length)
    return { status: social.length ? 'social_only' : 'no_site', reasons: social.length ? ['only_social_links'] : ['no_links'], confidence: 'high', checked: [], social };
  const checked = await Promise.all([...own, ...builder].slice(0, 3).map(u => checkUrl(u, opt)));
  for (const c of checked) if (builder.includes(c.url) && c.status === 'ok') { c.status = 'outdated'; c.reasons.push('builder_subdomain'); }
  const top = best(checked);
  return { status: top.status, reasons: top.reasons, confidence: top.confidence, checked, social };
}

// Параллельная проверка списка с ограничением.
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}
