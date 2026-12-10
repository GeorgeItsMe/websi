// Google Maps: выдача поиска из самой страницы. Первая порция лежит во встроенном состоянии страницы,
// следующие она догружает при прокрутке списка — их текст мы забираем прямо в странице.
// В выдаче сразу есть телефон, сайт, рейтинг и число отзывов. У рекламных карточек данных меньше:
// сайт у них не указан вовсе, поэтому такие карточки дочитываются отдельно (readContacts).
import { cleanUrl, uniq } from './common.mjs';
import { L } from '../i18n.mjs';

// Данные Google — вложенные массивы без имён полей. Место узнаём по форме: [10] — идентификатор, [11] — название.
const isPlace = d => Array.isArray(d) && typeof d[11] === 'string' && d[11] && typeof d[10] === 'string' && /^0x[0-9a-f]+:0x[0-9a-f]+$/.test(d[10]);
const parse = text => { try { return JSON.parse(String(text).replace(/^\)\]\}'\s*/, '')); } catch { return null; } };
// Все места в произвольном ответе; внутри строк бывают вложенные JSON-ответы.
export function findPlaces(node, out = [], depth = 0) {
  if (depth > 14) return out;
  if (typeof node === 'string') { if (node.length > 500 && node.startsWith(")]}'")) findPlaces(parse(node), out, depth + 1); return out; }
  if (!Array.isArray(node)) { if (node && typeof node === 'object') for (const v of Object.values(node)) findPlaces(v, out, depth + 1); return out; }
  if (isPlace(node)) { out.push(node); return out; }
  for (const v of node) if (v && typeof v === 'object' || typeof v === 'string') findPlaces(v, out, depth + 1);
  return out;
}
// Ссылка на сайт иногда завёрнута в переадресацию Google.
function siteOf(v) {
  let u = Array.isArray(v) ? v[0] : null; if (typeof u !== 'string' || !u) return null;
  if (u.startsWith('/url?')) u = 'https://www.google.com' + u;
  try { const x = new URL(u); if (/(^|\.)google\.[a-z.]+$/.test(x.hostname) && x.pathname === '/url') u = x.searchParams.get('q') || x.searchParams.get('url') || u; } catch { return null; }
  return cleanUrl(u);
}
// Часы работы: дни с одинаковым временем склеиваем в диапазоны. Названия дней приходят на языке запроса.
function hoursOf(v) {
  const days = (Array.isArray(v?.[0]) ? v[0] : []).filter(d => Array.isArray(d) && typeof d[0] === 'string' && typeof d[1] === 'number')
    .map(d => ({ name: d[0], n: d[1], text: (d[3] || []).map(x => x?.[0]).filter(Boolean).join(', ') })).sort((a, b) => a.n - b.n);
  if (days.length < 7 || days.some(d => !d.text)) return '';
  const groups = [];
  for (const d of days) { const g = groups.at(-1); if (g && g.text === d.text) g.to = d.name; else groups.push({ from: d.name, to: d.name, text: d.text }); }
  return groups.map(g => `${g.from === g.to ? g.from : g.from + '–' + g.to}: ${g.text}`).join('; ');
}

export function normalize(d) {
  if (!isPlace(d)) return null;
  const meta = d[227]?.[0] || []; const placeId = typeof meta[4] === 'string' ? meta[4] : '';
  const id = placeId || d[10].replace(':', '_');
  const phone = d[178]?.[0]?.[3] || d[178]?.[0]?.[0] || null; const local = d[178]?.[0]?.[0] || '';
  const photo = d[72]?.[0]?.[1]?.[6]?.[0] || d[37]?.[0]?.[0]?.[6]?.[0] || null;
  const site = siteOf(d[7]);
  // Полная карточка несёт десятки полей, рекламная — только самое основное, и сайта в ней нет даже у тех, у кого он есть.
  const full = d[7] != null || d[25] != null || d[57] != null || d[78] != null || d[164] != null;
  return {
    source: 'google', id, name: d[11].trim(),
    address: (Array.isArray(d[2]) ? d[2].filter(x => typeof x === 'string').join(', ') : '') || d[39] || '', city: '',
    lat: typeof d[9]?.[2] === 'number' ? d[9][2] : null, lon: typeof d[9]?.[3] === 'number' ? d[9][3] : null,
    phones: uniq([phone]), phoneLocal: phone && local && local !== phone ? { [phone]: local } : {}, urls: uniq([site]),
    categories: uniq(Array.isArray(d[13]) ? d[13].filter(x => typeof x === 'string') : []),
    hours: hoursOf(d[203]),
    reviewCount: typeof d[4]?.[8] === 'number' ? d[4][8] : null, rating: typeof d[4]?.[7] === 'number' ? d[4][7] : null,
    closed: null,
    photo: typeof photo === 'string' && photo.startsWith('https://') ? photo.replace(/=w\d+-h\d+[^/]*$/, '=w240-h240-k-no') : null, photoCount: 0,
    hasContacts: full,
    cardUrl: placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : `https://www.google.com/maps/search/${encodeURIComponent(d[11])}`,
  };
}

// Ставится до загрузки страницы: складывает тексты ответов поиска в window.__websi, чтобы не запрашивать их второй раз.
const TAP = `(()=>{ if (window.__websi) return; const box = window.__websi = []; const want = u => /\\/search\\?(.*&)?tbm=map/.test(String(u));
  const open = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (want(u)) this.addEventListener('load', () => { try { box.push(this.responseText); } catch (e) {} }); return open.apply(this, arguments); };
  const f = window.fetch; window.fetch = function (input) { const p = f.apply(this, arguments); try { const u = typeof input === 'string' ? input : input && input.url; if (want(u)) p.then(r => r.clone().text()).then(t => box.push(t)).catch(() => {}); } catch (e) {} return p; }; })()`;
const STATE = `(()=>{const out=[];const walk=(x,d)=>{if(x==null||d>5)return;if(typeof x==='string'){if(x.length>500)out.push(x)}else if(typeof x==='object')for(const v of Object.values(x))walk(v,d+1)};try{walk(window.APP_INITIALIZATION_STATE,0)}catch(e){}return out})()`;
const TAKE = `(()=>{const b=window.__websi||[];return b.splice(0,b.length)})()`;
const SCROLL = `(()=>{const f=document.querySelector('div[role="feed"]');if(!f)return 'none';f.scrollTop=f.scrollHeight;const last=f.lastElementChild;return last&&!last.querySelector('a')&&/\\S/.test(last.textContent||'')&&f.querySelectorAll('a.hfpxzc').length>0&&last.querySelector('span')?'maybe-end':'ok'})()`;
const CONSENT = `(()=>{if(!/consent\\.google\\./.test(location.host))return false;const b=[...document.querySelectorAll('form button, form input[type=submit]')];(b[0]).click();return true})()`;

async function settle(page, log) {
  if (await page.eval(CONSENT).catch(() => false)) { log(L('Google Maps: закрываю окно согласия на cookie')); await page.sleep(6000); }
  const blocked = async () => /\/sorry\//.test(await page.url());
  if (!await blocked()) return;
  log(L('Google показал проверку «я не робот» — пройди её в открытом окне Chrome, я подожду (до 5 минут)'));
  for (let i = 0; i < 150; i++) { await page.sleep(2000); if (!await blocked()) { await page.sleep(3000); return; } }
  throw new Error(L('проверка Google не пройдена за 5 минут'));
}

export async function search({ page, niche, city, limit = 500, lang = 'en', log = () => {} }) {
  const tap = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: TAP });
  try {
    await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(`${niche} ${city}`)}?hl=${encodeURIComponent(lang)}`, 5000);
    await settle(page, log);
    const out = new Map();
    // Одна и та же компания приходит и рекламной, и обычной карточкой: оставляем ту, где данных больше.
    const add = texts => { for (const t of texts) for (const d of findPlaces(t)) { const n = normalize(d); if (n && (!out.has(n.id) || (n.hasContacts && !out.get(n.id).hasContacts))) out.set(n.id, n); } };
    add(await page.eval(STATE)); add(await page.eval(TAKE));
    log(L('Google Maps: {n}', { n: out.size }));
    for (let idle = 0; idle < 4 && out.size < limit;) {
      if (await page.eval(SCROLL) === 'none') break;
      await page.sleep(1800 + Math.random() * 900);
      await settle(page, log);
      const before = out.size; add(await page.eval(TAKE));
      if (out.size > before) { idle = 0; log(L('Google Maps: {n}', { n: out.size })); } else idle++;
    }
    return [...out.values()].slice(0, limit);
  } finally { await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: tap.identifier }).catch(() => {}); }
}

// Дочитываем карточки, в которых не было данных о сайте: открываем место и берём его полную запись.
export async function readContacts({ page, records, lang = 'en', log = () => {} }) {
  let done = 0;
  for (const r of records) {
    try {
      await page.goto(`${r.cardUrl}&hl=${encodeURIComponent(lang)}`, 2500, 20_000);
      await settle(page, log);
      const hit = (await page.eval(STATE)).flatMap(t => findPlaces(t)).map(normalize).find(n => n && n.id === r.id && n.hasContacts);
      if (hit) Object.assign(r, { urls: hit.urls, phones: uniq([...r.phones, ...hit.phones]), phoneLocal: { ...r.phoneLocal, ...hit.phoneLocal }, hours: r.hours || hit.hours, categories: uniq([...r.categories, ...hit.categories]), hasContacts: true });
    } catch (e) { log(L('Google Maps: карточка «{name}» не прочиталась — {detail}', { name: r.name, detail: e.message })); }
    if (++done % 10 === 0) log(L('Google Maps: карточек прочитано {done} из {total}', { done, total: records.length }));
    await page.sleep(600 + Math.random() * 600);
  }
}
