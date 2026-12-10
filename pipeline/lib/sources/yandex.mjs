// Яндекс Карты: выдача поиска из самой страницы. Первая порция лежит во встроенном JSON,
// следующие страница догружает при прокрутке списка — мы их перехватываем.
// В выдаче сразу есть телефоны, сайт, соцсети и число отзывов.
import { waitCaptcha, cleanUrl, uniq } from './common.mjs';
import { L } from '../i18n.mjs';

export function normalize(it) {
  const id = String(it?.id || '');
  if (!/^\d+$/.test(id) || !it.title) return null;
  const c = it.coordinates; const [lon, lat] = Array.isArray(c) ? c : [c?.lon, c?.lat];
  return {
    source: 'yandex', id, name: String(it.title).trim(),
    address: it.fullAddress || it.address || '', city: it.compositeAddress?.locality || '',
    lat: typeof lat === 'number' ? lat : null, lon: typeof lon === 'number' ? lon : null,
    phones: uniq((it.phones || []).map(p => p.number || p.value)),
    urls: uniq([...(it.urls || []), ...(it.socialLinks || []).map(s => s.href)].map(cleanUrl)),
    categories: uniq((it.categories || []).map(x => x.name)),
    hours: it.workingTimeText || '',
    reviewCount: it.ratingData?.reviewCount ?? null, rating: it.ratingData?.ratingValue ?? null,
    closed: /closed|permanent/i.test(it.status || '') && it.status !== 'open' ? it.status : null,
    // Фото из карточки: логотип, если бизнес его загрузил, иначе первое фото. %s — размер (S ≈ 200 px).
    photo: (it.businessImages?.logo?.urlTemplate || it.photos?.urlTemplate || it.photos?.items?.[0]?.urlTemplate || '').replace('%s', 'S') || null,
    photoCount: it.photos?.count ?? 0,
    hasContacts: true,
    cardUrl: `https://yandex.ru/maps/org/${id}/`,
  };
}

// Первый массив items с организациями в произвольном JSON выдачи.
export function findItems(node, depth = 0) {
  if (!node || depth > 60 || typeof node !== 'object') return null;
  if (!Array.isArray(node) && Array.isArray(node.items) && node.items.some(x => x && x.id && x.title && (x.coordinates || x.address))) return node.items;
  for (const v of Array.isArray(node) ? node : Object.values(node)) { const r = findItems(v, depth + 1); if (r) return r; }
  return null;
}

const SCROLL = `(()=>{const s=document.querySelector('.scroll__container');if(!s)return false;s.scrollTop=s.scrollHeight;return true})()`;
const SSR = `[...document.querySelectorAll('script[type="application/json"]')].map(s=>s.textContent)`;

export async function search({ page, niche, city, limit = 500, log = () => {} }) {
  const cap = page.capture(u => u.includes('/maps/api/search'));
  try {
    await page.goto('https://yandex.ru/maps/?text=' + encodeURIComponent(`${niche} ${city}`), 5000);
    await waitCaptcha(page, log);
    const out = new Map(); let seen = 0;
    const add = items => { for (const it of items || []) { const n = normalize(it); if (n && !out.has(n.id)) out.set(n.id, n); } };
    for (const raw of await page.eval(SSR)) { try { add(findItems(JSON.parse(raw))); } catch {} }
    log(L('Яндекс Карты: {n}', { n: out.size }));
    for (let idle = 0; idle < 4 && out.size < limit;) {
      if (!await page.eval(SCROLL)) break;
      await page.sleep(1800 + Math.random() * 900);
      await waitCaptcha(page, log);
      if (cap.items.length > seen) {
        for (const r of cap.items.slice(seen)) add(findItems(r.body));
        seen = cap.items.length; idle = 0; log(L('Яндекс Карты: {n}', { n: out.size }));
      } else idle++;
    }
    return [...out.values()].slice(0, limit);
  } finally { cap.stop(); }
}
