// 2ГИС: выдача поиска из встроенного состояния страницы (12 компаний на страницу).
// Контактов в выдаче нет — они есть только в карточке фирмы, её читаем отдельно (readContacts).
import { waitCaptcha, cleanUrl, uniq } from './common.mjs';
import { L } from '../i18n.mjs';

const STATE = /(?:var\s+|window\.)initialState\s*=\s*JSON\.parse\(\s*'((?:\\.|[^'\\])*)'\s*\)/;
// Разбор строкового литерала JS без eval.
const unquote = s => s.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (_, e) =>
  e[0] === 'u' || e[0] === 'x' ? String.fromCharCode(parseInt(e.slice(1), 16)) : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' }[e] ?? e));
export function stateFromHtml(html) { const m = STATE.exec(html); if (!m) return null; try { return JSON.parse(unquote(m[1])); } catch { return null; } }

export function normalize(item) {
  const id = String(item?.id || '').split('_')[0];
  if (!/^\d+$/.test(id) || !item.name || item.type !== 'branch') return null;
  const contacts = (item.contact_groups || []).flatMap(g => g.contacts || []);
  return {
    source: 'gis2', id, name: item.name.trim(),
    address: item.address_name || '', city: (item.adm_div || []).find(d => ['city', 'town', 'settlement'].includes(d.type))?.name || '',
    lat: item.point?.lat ?? null, lon: item.point?.lon ?? null,
    phones: uniq(contacts.filter(c => c.type === 'phone').map(c => c.text || c.value)),
    // Только то, что показано в карточке (text/url), а не рекламные редиректы из value.
    urls: uniq(contacts.filter(c => !['phone', 'email', 'fax', 'pobox'].includes(c.type)).map(c => cleanUrl(c.url || (/^https?:/.test(c.value || '') ? c.value : '')))),
    emails: uniq(contacts.filter(c => c.type === 'email').map(c => c.value)),
    categories: uniq((item.rubrics || []).map(r => r.name)),
    reviewCount: item.reviews?.general_review_count ?? null, rating: item.reviews?.general_rating ?? null,
    branchCount: item.org?.branch_count ?? null,
    photo: (item.external_content || []).find(e => e.main_photo_url)?.main_photo_url || null,
    photoCount: (item.external_content || []).reduce((n, e) => n + (e.type === 'photo_album' ? e.count || 0 : 0), 0),
    hasContacts: Array.isArray(item.contact_groups),
    cardUrl: `https://2gis.ru/firm/${id}`,
  };
}

const profiles = state => Object.values(state?.data?.entity?.profile || {}).map(p => p?.data).filter(Boolean);

export async function search({ page, niche, city, limit = 500, log = () => {} }) {
  const out = new Map(); let base = null, pages = 1;
  for (let n = 1; n <= pages && out.size < limit; n++) {
    await page.goto(n === 1 ? 'https://2gis.ru/search/' + encodeURIComponent(`${niche} ${city}`) : `${base}/page/${n}`, 2500 + Math.random() * 1000);
    await waitCaptcha(page, log);
    const state = stateFromHtml(await page.html());
    if (!state) { log(L('2ГИС: страница без данных, останавливаюсь')); break; }
    if (n === 1) {
      base = (await page.url()).split(/[?#]/)[0].replace(/\/page\/\d+$/, '').replace(/\/$/, '');
      pages = Math.min(JSON.stringify(state.data.search || {}).match(/"pages":\s*(\d+)/)?.[1] | 0 || 1, 100);
    }
    const before = out.size;
    for (const d of profiles(state)) { const r = normalize(d); if (r && !out.has(r.id)) out.set(r.id, r); }
    log(L('2ГИС: {n} (страница {page} из {pages})', { n: out.size, page: n, pages }));
    if (out.size === before) break;
  }
  return [...out.values()].slice(0, limit);
}

// Контакты из карточек фирм. Грузим HTML карточки запросом со страницы 2ГИС, по одной, с паузой.
export async function readContacts({ page, records, log = () => {} }) {
  if (!/\/\/2gis\.ru\//.test(await page.url())) { await page.goto('https://2gis.ru/', 2500); await waitCaptcha(page, log); }
  let done = 0;
  for (const rec of records) {
    try {
      const html = await page.eval(`fetch('/firm/${rec.id}',{credentials:'include'}).then(r=>r.ok?r.text():'')`);
      const data = stateFromHtml(html)?.data?.entity?.profile?.[rec.id]?.data;
      const full = data && normalize(data);
      if (full?.hasContacts) Object.assign(rec, { phones: full.phones, urls: full.urls, emails: full.emails, hasContacts: true, photo: rec.photo || full.photo });
    } catch {}
    if (++done % 20 === 0) log(L('2ГИС: карточек прочитано {done} из {total}', { done, total: records.length }));
    await page.sleep(500 + Math.random() * 500);
  }
  return records;
}
