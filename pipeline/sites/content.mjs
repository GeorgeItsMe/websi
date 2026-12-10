// Лид из сбора + пак ниши -> контент сайта. Один и тот же контент подходит любому шаблону.
// Правило: о компании пишем только то, что есть в её карточке. Ничего не выдумываем.
import { slugId } from './niche.mjs';
import { siteStrings } from './locale.mjs';
const CITY_IN = { 'Казань': 'Казани', 'Москва': 'Москве', 'Санкт-Петербург': 'Санкт-Петербурге', 'Екатеринбург': 'Екатеринбурге', 'Новосибирск': 'Новосибирске',
  'Нижний Новгород': 'Нижнем Новгороде', 'Самара': 'Самаре', 'Уфа': 'Уфе', 'Краснодар': 'Краснодаре', 'Ростов-на-Дону': 'Ростове-на-Дону', 'Челябинск': 'Челябинске',
  'Омск': 'Омске', 'Пермь': 'Перми', 'Воронеж': 'Воронеже', 'Волгоград': 'Волгограде', 'Красноярск': 'Красноярске', 'Тюмень': 'Тюмени', 'Сочи': 'Сочи', 'Тверь': 'Твери' };
export const cityIn = c => CITY_IN[c] || (/[бвгджзклмнпрстфхцчшщ]$/i.test(c) ? c + 'е' : /а$/.test(c) ? c.slice(0, -1) + 'е' : /ь$/.test(c) ? c.slice(0, -1) + 'и' : 'городе ' + c);
const digits = p => String(p).replace(/\D/g, '');
export const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// Российские номера приводим к одному виду. Остальные показываем так, как их пишут в стране компании
// (local — запись из карточки), а в ссылку для звонка кладём международный номер.
export function fmtPhone(p, local = '') {
  const raw = String(p).trim(); let d = digits(raw);
  const ru = /^\+?7\d{10}$|^8\d{10}$/.test(raw.replace(/[\s()-]/g, '')) || (!raw.startsWith('+') && d.length === 10 && !local);
  if (!ru) return { text: local || raw, href: 'tel:' + (raw.startsWith('+') ? '+' : '') + d, mobile: false };
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d;
  return { text: `+7 ${d.slice(1, 4)} ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}`, href: 'tel:+' + d, mobile: d[1] === '9' };
}

// Возвращает { content, stock }: stock — какие готовые фото из пака положить в какие слоты (решает сборщик).
export function buildContent(lead, pack, { city, preview = true, studio = {}, lang = 'ru' } = {}) {
  const T = siteStrings(lang);
  // «Название, тип заведения» — так пишет 2ГИС. В названиях из Google запятая — часть названия, их не делим.
  const [brand, ...rest] = lead.sources?.google ? [lead.name.trim()] : lead.name.split(',').map(s => s.trim());
  const descriptor = rest.join(', ');
  const town = city || lead.city || '';
  // «в Казани» по-русски требует падежа; в остальных языках город подставляется как есть.
  const inCity = !town ? '' : T.lang === 'ru' ? 'в ' + cityIn(town) : T('inCity', { city: town });
  const fill = s => String(s ?? '').replace(/\{What\}/g, cap(pack.what)).replace(/\{what\}/g, pack.what).replace(/\{inCity\}/g, inCity || T('nearYou')).replace(/\{brand\}/g, brand);
  const phones = (lead.phones || []).map(p => fmtPhone(p, lead.phoneLocal?.[p])).sort((a, b) => b.mobile - a.mobile).map(({ text, href }) => ({ text, href }));
  const waUrl = (lead.urls || []).find(u => /wa\.me|whatsapp/.test(u));
  const waNum = waUrl ? digits(waUrl.split('?')[0]) : '';
  const tgUrl = (lead.urls || []).find(u => /t\.me|telegram/.test(u)) || '';
  const vkUrl = (lead.urls || []).find(u => /vk\.(com|ru)/.test(u)) || '';
  // С зарубежного адреса Яндекс отдаёт рубрики по-английски: на русский сайт такие не берём.
  const cats = (lead.categories || []).filter(c => T.lang !== 'ru' || /[а-яё]/i.test(c));

  let services = (pack.services || []).map(s => [...s]);
  // Услуги из рубрик карточки: если рубрика совпала, услуга встаёт в начало списка.
  for (const [re, service, replaces] of pack.fromCategories || []) {
    if (!(lead.categories || []).some(c => re.test(c))) continue;
    const at = replaces ? services.findIndex(s => s[0] === replaces) : -1;
    if (at >= 0) services.splice(at, 1);
    services.unshift(service);
  }
  // У запасного пака своих услуг нет — показываем рубрики карточки как есть.
  // Одна рубрика блок услуг не наполняет: тогда обходимся без него.
  if (!services.length && cats.length > 1) services = cats.slice(0, 6).map(c => [cap(c), '']);
  services = services.slice(0, 6);
  const stock = { ...(pack.photos || {}) };
  const seen = new Set();
  const svc = services.map(([title, text, photo, tag]) => {
    let id = slugId(title); while (seen.has(id)) id += '-2'; seen.add(id);
    if (photo) stock['svc-' + id] = photo;
    return { id, title: fill(title), text: fill(text || ''), tag: tag || '', photo: '' };
  });

  // Рейтинг показываем только хороший: плохой на собственном сайте бизнесу не нужен.
  // Откуда рейтинг: при склейке источников в лид попадает оценка 2ГИС, иначе — того источника, что есть.
  const src = lead.sources?.gis2 ? 'gis2' : lead.sources?.google ? 'google' : 'yandex';
  const rating = lead.rating >= 4 && lead.reviewCount >= 3 ? {
    value: T.lang === 'ru' ? (+lead.rating).toFixed(1) : new Intl.NumberFormat(T.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(lead.rating),
    count: lead.reviewCount, countText: T.n('reviews_' + src, lead.reviewCount), label: T.n('reviewsLabel_' + src, lead.reviewCount), ratingLabel: T('ratingLabel_' + src),
    url: (lead.cards || []).find(c => c.includes({ gis2: '2gis', google: 'google', yandex: 'yandex' }[src])) || lead.cards?.[0] || '',
  } : null;

  const dash = descriptor ? ' — ' + descriptor : '';
  const aboutTail = pack.aboutText?.length ? pack.aboutText.map(fill)
    : [T('aboutWhat', { what: cats.length ? cats.slice(0, 3).map(c => T.lang === 'ru' ? c.toLowerCase() : c).join(', ') : pack.what }), T('aboutHow')];
  const hero = { title: [fill(pack.hero.title[0]), fill(pack.hero.title[1])], sub: fill(pack.hero.sub) };
  const content = {
    version: 1, preview, lang: T.lang, map: lead.sources?.google && !lead.sources.yandex && !lead.sources.gis2 ? 'google' : 'yandex',
    brand, descriptor: cap(descriptor), mark: (brand.match(/[\p{L}\p{N}]/u) || ['•'])[0].toUpperCase(),
    city: town, cityIn: town && T.lang === 'ru' ? cityIn(town) : '', inCity,
    eyebrow: [cap(descriptor) || cap(pack.what), town].filter(Boolean).join(' · '),
    hero, band: fill(pack.band || ''), steps: (pack.steps || []).map(([title, text]) => ({ title: fill(title), text: fill(text) })), services: svc,
    about: [T('aboutFirst', { brand, descriptor: dash, inCity: inCity ? ' ' + inCity : '' }), ...aboutTail],
    phone: phones[0] || null, phones,
    wa: waNum ? { num: waNum, url: `https://wa.me/${waNum}` } : null, tg: tgUrl, vk: vkUrl,
    address: lead.address || '', lat: lead.lat ?? null, lon: lead.lon ?? null, hours: lead.hours || '',
    rating, form: { title: fill(pack.formTitle), hint: fill(pack.formHint) },
    colors: { ...pack.colors }, ui: { ...(pack.ui || {}) }, logo: pack.logo || '', credits: pack.credits || '', img: {},
    footer: { name: studio.name || '', url: studio.url || '' },
    seo: { title: T('seoTitle', { brand, descriptor: dash, inCity: inCity ? ' ' + inCity : '' }), description: `${cap(pack.what)}${inCity ? ' ' + inCity : ''}. ${hero.sub.split('. ')[0].replace(/\.$/, '')}.` },
  };
  return { content, stock };
}

// ── Проверка контента после правок (вручную или агентом) ──
const COLOR = /^(#[0-9a-f]{3,8}|(?:oklch|oklab|rgb|rgba|hsl|hsla)\([0-9a-z%.,\s/+-]+\))$/i;
const isStr = v => typeof v === 'string';
const httpUrl = v => v === '' || /^https?:\/\/[^\s"'<>]+$/i.test(v);
const asset = v => v === '' || /^assets\/[A-Za-z0-9._-]+$/.test(v);
// Возвращает список ошибок; пустой — контент годится для шаблона.
export function validateContent(c) {
  const e = []; const need = (ok, msg) => { if (!ok) e.push(msg); };
  if (!c || typeof c !== 'object') return ['content: нужен объект'];
  for (const k of ['brand', 'descriptor', 'mark', 'city', 'cityIn', 'eyebrow', 'band', 'address', 'hours', 'tg', 'vk', 'credits']) need(isStr(c[k]), `${k}: нужна строка`);
  need(isStr(c.inCity ?? '') && isStr(c.lang ?? 'ru') && ['google', 'yandex', undefined].includes(c.map), 'inCity и lang: строки; map: google или yandex');
  need(isStr(c.brand) && c.brand.trim(), 'brand: название не может быть пустым');
  need(typeof c.preview === 'boolean', 'preview: true или false');
  need(c.hero && Array.isArray(c.hero.title) && c.hero.title.length === 2 && c.hero.title.every(isStr) && isStr(c.hero.sub), 'hero: нужны title из двух строк и sub');
  need(Array.isArray(c.about) && c.about.every(isStr), 'about: массив строк');
  need(Array.isArray(c.steps) && c.steps.every(s => s && isStr(s.title) && isStr(s.text)), 'steps: массив {title, text}');
  need(Array.isArray(c.services) && c.services.length <= 12 && c.services.every(s => s && isStr(s.id) && /^[a-z0-9-]+$/.test(s.id) && isStr(s.title) && isStr(s.text) && isStr(s.tag ?? '') && asset(s.photo ?? '')),
    'services: до 12 элементов {id, title, text, tag, photo}; id — латиница, цифры и дефис; photo — путь assets/…');
  need(new Set((c.services || []).map(s => s?.id)).size === (c.services || []).length, 'services: id не должны повторяться');
  const phone = p => p && isStr(p.text) && /^tel:\+?[0-9]+$/.test(p.href || '');
  need(c.phone === null || phone(c.phone), 'phone: null или {text, href: "tel:+7…"}');
  need(Array.isArray(c.phones) && c.phones.every(phone), 'phones: массив {text, href}');
  need(c.wa === null || (c.wa && /^[0-9]{6,15}$/.test(c.wa.num || '') && httpUrl(c.wa.url)), 'wa: null или {num: цифры, url}');
  need(httpUrl(c.tg) && httpUrl(c.vk), 'tg и vk: ссылки http(s) или пустая строка');
  need(c.rating === null || (c.rating && isStr(c.rating.value) && Number.isFinite(c.rating.count) && isStr(c.rating.countText) && isStr(c.rating.label ?? '') && isStr(c.rating.ratingLabel ?? '') && httpUrl(c.rating.url ?? '')), 'rating: null или {value, count, countText, label, ratingLabel, url}');
  need((c.lat === null || Number.isFinite(c.lat)) && (c.lon === null || Number.isFinite(c.lon)), 'lat и lon: числа или null');
  need(c.form && isStr(c.form.title) && isStr(c.form.hint), 'form: {title, hint}');
  need(c.colors && ['ink', 'accent', 'paper', 'tint'].every(k => COLOR.test(c.colors[k] || '')) && Object.values(c.colors).every(v => COLOR.test(v)), 'colors: ink, accent, paper, tint (и необязательные dark, dark2, gold) — цвета вида #rrggbb');
  need(c.ui && typeof c.ui === 'object' && Object.values(c.ui).every(v => isStr(v) || (Array.isArray(v) && v.every(isStr))), 'ui: строки или массивы строк');
  need(c.img && typeof c.img === 'object' && Object.values(c.img).every(asset), 'img: пути вида assets/имя.jpg');
  need(c.footer && isStr(c.footer.name) && httpUrl(c.footer.url ?? ''), 'footer: {name, url}');
  need(c.seo && isStr(c.seo.title) && isStr(c.seo.description), 'seo: {title, description}');
  return e;
}
