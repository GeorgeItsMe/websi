// Общее для шаблонов: экранирование, иконки, карта, разметка для поисковиков.
// T — строки на языке сайта (sites/locale.mjs).
import { siteStrings } from '../locale.mjs';
export const strings = c => siteStrings(c.lang);
// Пометка строки для словаря кабинета: названия шаблонов и мест под фото переводятся при показе.
export const N_ = s => s;
export const h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Свои стили дописываются в конец <style>; закрывающий тег внутри них обрезаем, чтобы стили не стали разметкой.
export const safeCss = css => String(css || '').replace(/<\/?\s*style/gi, '').replace(/<!--|-->/g, '');
// Карта: для компаний из Google Maps — карта Google, для остальных — виджет Яндекса. Обе без ключей.
export const mapUrl = c => !(Number.isFinite(c.lat) && Number.isFinite(c.lon)) ? '' : c.map === 'google'
  ? `https://www.google.com/maps?q=${c.lat},${c.lon}&z=16&hl=${encodeURIComponent(c.lang || 'en')}&output=embed`
  : `https://yandex.ru/map-widget/v1/?ll=${c.lon}%2C${c.lat}&z=16&pt=${c.lon}%2C${c.lat}%2Cpm2rdm`;
export const ldJson = c => JSON.stringify({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.brand, description: c.seo.description, telephone: c.phone?.text,
  address: c.address ? { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: c.city, addressCountry: 'RU' } : undefined,
  geo: Number.isFinite(c.lat) && Number.isFinite(c.lon) ? { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lon } : undefined,
  aggregateRating: c.rating ? { '@type': 'AggregateRating', ratingValue: c.rating.value, reviewCount: c.rating.count } : undefined }).replace(/</g, '\\u003c');
export const footerBy = (c, T) => !c.footer?.name ? '' : T('madeBy', { name: c.footer.url
  ? `<a class="by" href="${h(c.footer.url)}" target="_blank" rel="noopener">${h(c.footer.name)}</a>` : h(c.footer.name) });
// Строка с подстановкой названия: само название экранируем, разметка из словаря остаётся.
export const ribbon = (c, T) => c.preview ? `<div class="ribbon">${T('ribbon', { brand: h(c.brand) })}</div>` : '';
// Форма без сервера: открывает мессенджер с готовым сообщением, а если его нет — набирает номер.
export const formJs = T => `document.getElementById('form')?.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, name = f.name.value.trim(), task = f.task.value.trim();
  if (f.dataset.wa) open('https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(${JSON.stringify(T('formHello'))} + (name ? ' ' + ${JSON.stringify(T('formMyName', { name: '{name}' }))}.replace('{name}', name) : '') + '\\n' + task), '_blank', 'noopener');
  else if (f.dataset.tel) location.href = f.dataset.tel;
});`.replace(/<\/script/gi, '<\\/script');
// Значок вкладки: первая буква названия на акцентном цвете. Картинкой в самой странице, без отдельного файла.
export const favicon = c => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${c.colors.accent}"/><text x="32" y="45" font-family="Arial,sans-serif" font-size="38" font-weight="700" text-anchor="middle" fill="#fff">${h(c.mark)}</text></svg>`)}">`;
// Адрес для показа: город дописываем спереди, только если его нет в самом адресе (Google отдаёт адрес уже с городом).
export const placeOf = c => c.address && c.city && c.address.toLowerCase().includes(c.city.toLowerCase()) ? c.address : [c.city, c.address].filter(Boolean).join(', ');
