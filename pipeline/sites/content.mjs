// Лид из сбора + ниша -> контент для шаблона. Один и тот же контент подходит любому шаблону.
// Правило: о компании пишем только то, что есть в её карточке. Ничего не выдумываем.
const CITY_IN = { 'Казань': 'Казани', 'Москва': 'Москве', 'Санкт-Петербург': 'Санкт-Петербурге', 'Екатеринбург': 'Екатеринбурге', 'Новосибирск': 'Новосибирске',
  'Нижний Новгород': 'Нижнем Новгороде', 'Самара': 'Самаре', 'Уфа': 'Уфе', 'Краснодар': 'Краснодаре', 'Ростов-на-Дону': 'Ростове-на-Дону', 'Челябинск': 'Челябинске',
  'Омск': 'Омске', 'Пермь': 'Перми', 'Воронеж': 'Воронеже', 'Волгоград': 'Волгограде', 'Красноярск': 'Красноярске', 'Тюмень': 'Тюмени', 'Сочи': 'Сочи', 'Тверь': 'Твери' };
export const cityIn = c => CITY_IN[c] || (/[бвгджзклмнпрстфхцчшщ]$/i.test(c) ? c + 'е' : /а$/.test(c) ? c.slice(0, -1) + 'е' : /ь$/.test(c) ? c.slice(0, -1) + 'и' : 'городе ' + c);
const digits = p => String(p).replace(/\D/g, '');
const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

export function fmtPhone(p) {
  let d = digits(p); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d;
  if (d.length !== 11 || d[0] !== '7') return { text: String(p).trim(), href: 'tel:+' + d, mobile: false };
  return { text: `+7 ${d.slice(1, 4)} ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}`, href: 'tel:+' + d, mobile: d[1] === '9', digits: d };
}

export function buildContent(lead, niche, { city, preview = true } = {}) {
  const [brand, ...rest] = lead.name.split(',').map(s => s.trim());
  const descriptor = rest.join(', ');
  const town = city || lead.city || '';
  const phones = (lead.phones || []).map(fmtPhone).sort((a, b) => b.mobile - a.mobile);
  const waUrl = (lead.urls || []).find(u => /wa\.me|whatsapp/.test(u));
  const waNum = waUrl ? digits(waUrl.split('?')[0]) : '';
  const tgUrl = (lead.urls || []).find(u => /t\.me|telegram/.test(u)) || '';
  const vkUrl = (lead.urls || []).find(u => /vk\.(com|ru)/.test(u)) || '';

  const services = niche.services.map(s => [...s]);
  for (const [re, service, replaces] of niche.fromCategories || []) {
    if (!(lead.categories || []).some(c => re.test(c))) continue;
    const at = replaces ? services.findIndex(s => s[0] === replaces) : -1;
    if (at >= 0) services.splice(at, 1);
    services.unshift(service);
  }

  // Рейтинг показываем только хороший: плохой на собственном сайте бизнесу не нужен.
  const gis = !!lead.sources?.gis2;
  const rating = lead.rating >= 4 && lead.reviewCount >= 3 ? {
    value: (+lead.rating).toFixed(1), count: lead.reviewCount, countText: `${lead.reviewCount} ${plural(lead.reviewCount, 'отзыв', 'отзыва', 'отзывов')}`,
    where: gis ? '2ГИС' : 'Яндекс Картах', url: (lead.cards || []).find(c => gis ? c.includes('2gis') : c.includes('yandex')) || lead.cards?.[0] || '',
  } : null;

  const cats = (lead.categories || []).filter(c => /[а-яё]/i.test(c)).slice(0, 3).map(c => c.toLowerCase());
  return {
    preview, lang: 'ru',
    brand, descriptor: cap(descriptor), mark: (brand.match(/[A-Za-zА-Яа-яЁё0-9]/) || ['•'])[0].toUpperCase(),
    city: town, cityIn: town ? cityIn(town) : '',
    eyebrow: [cap(descriptor) || cap(niche.what), town].filter(Boolean).join(' · '),
    hero: niche.hero, band: niche.band, steps: niche.steps || [], ui: niche.ui || {}, logo: niche.logo || '', credits: niche.credits || '', services: services.slice(0, 6),
    about: [`«${brand}»${descriptor ? ' — ' + descriptor : ''}${town ? ' в ' + cityIn(town) : ''}.`,
      ...(niche.aboutText || [cats.length ? `Чем занимаемся: ${cats.join('; ')}.` : `Чем занимаемся: ${niche.what}.`,
        'Принимаем заявки по телефону и в мессенджерах. Напишите, что нужно сделать, — ответим и договоримся о времени.'])],
    phone: phones[0] || null, phones,
    wa: waNum ? { num: waNum, url: `https://wa.me/${waNum}` } : null, tg: tgUrl, vk: vkUrl,
    address: lead.address || '', lat: lead.lat, lon: lead.lon, hours: lead.hours || '',
    rating, form: { title: niche.formTitle, hint: niche.formHint },
    colors: niche.colors, photos: niche.photos,
    seo: { title: `${brand}${descriptor ? ' — ' + descriptor : ''}${town ? ' в ' + cityIn(town) : ''}`, description: `${cap(niche.what)}${town ? ' в ' + cityIn(town) : ''}. ${niche.hero.sub.split('. ')[0].replace(/\.$/, '')}.` },
  };
}
