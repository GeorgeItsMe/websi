// Хосты, которые не считаются собственным сайтом бизнеса.
export const SOCIAL = [
  'vk.com', 'vk.ru', 'vk.link', 'vk.me', 'vk.cc', 't.me', 'telegram.me', 'telegram.org', 'instagram.com', 'ok.ru',
  'wa.me', 'whatsapp.com', 'viber.com', 'max.ru', 'youtube.com', 'youtu.be', 'rutube.ru', 'facebook.com',
  'fb.com', 'tiktok.com', 'dzen.ru', 'zen.yandex.ru', 'twitter.com', 'x.com', 'pinterest.com',
  'taplink.cc', 'taplink.ws', 'linktr.ee', 'mssg.me', 'hipolink.me',
];
export const AGGREGATOR = [
  'avito.ru', 'yandex.ru', 'yandex.com', 'ya.ru', '2gis.ru', '2gis.com', 'zoon.ru', 'yell.ru', 'flamp.ru',
  'profi.ru', 'youdo.com', 'hh.ru', 'google.com', 'goo.gl', 'tripadvisor.ru', 'tripadvisor.com',
  'restoclub.ru', 'prodoctorov.ru', 'napopravku.ru', 'ozon.ru', 'wildberries.ru', 'uslugi.yandex.ru',
  'dikidi.net', 'dikidi.ru', 'yclients.com', 'n1.ru', 'cian.ru', 'drom.ru', 'auto.ru',
];
// Страница на поддомене конструктора: формально сайт есть, но своего домена нет.
export const BUILDER = [
  'tilda.ws', 'wixsite.com', 'wix.com', 'nethouse.ru', 'turbo.site', 'clients.site', 'tb.ru', 'orgs.biz',
  'ucoz.ru', 'ucoz.net', 'narod.ru', 'jimdofree.com', 'jimdo.com', 'weebly.com', 'business.site',
  'umi.ru', 'okis.ru', 'setup.ru', 'my1.ru', 'blogspot.com', 'wordpress.com', 'lpmotor.ru', 'bitrix24.site',
  'bitrix24site.by', 'flexbe.com', 'mozello.ru', 'craftum.io', 'creatium.site', 'site123.me',
];
// Куда редиректят истёкшие и припаркованные домены.
export const PARKING = [
  'sedo.com', 'sedoparking.com', 'dan.com', 'afternic.com', 'godaddy.com', 'hugedomains.com',
  'bodis.com', 'parkingcrew.net', 'reg.ru', 'nic.ru', 'ru-center.ru', 'r01.ru', 'webnames.ru',
  'timeweb.ru', 'timeweb.com', 'beget.com', 'beget.ru', 'sprinthost.ru', 'jino.ru', 'masterhost.ru',
  'hostinger.ru', 'hostinger.com', 'ihc.ru', 'domains.google', 'namecheap.com', 'above.com',
];

const inList = (host, list) => list.find(d => host === d || host.endsWith('.' + d));
export const hostKind = host => {
  host = host.toLowerCase().replace(/^www\./, '');
  if (inList(host, SOCIAL)) return 'social';
  if (inList(host, AGGREGATOR)) return 'aggregator';
  const b = inList(host, BUILDER);
  if (b && host !== b) return 'builder';      // поддомен конструктора
  if (b) return 'aggregator';                  // ссылка на сам конструктор — не сайт бизнеса
  if (inList(host, PARKING)) return 'parking';
  return 'own';
};
// Грубый «регистрируемый домен»: достаточно, чтобы отличить редирект на чужой сайт.
const SLD2 = /\.(com|net|org|co|msk|spb)\.[a-z]{2}$/;
export const baseDomain = host => {
  const p = host.toLowerCase().replace(/^www\./, '').split('.');
  return p.slice(SLD2.test(host) ? -3 : -2).join('.');
};
