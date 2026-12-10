// Этап 3: кому писать первым. Это порядок обзвона, а не вероятность продажи:
// по карточке на картах вероятность не посчитать, а настоящих сделок для калибровки пока нет.
//
// Приоритет = нужен ли сайт × жив ли бизнес × наш ли это клиент × легко ли связаться.
// Множители, а не сумма: один провал (госкомпания, сеть, нет контактов) обнуляет лид,
// и его нельзя «перекрыть» сотней отзывов. Каждый множитель от 0 до 1 и объясняется словами.
import { L, P } from './i18n.mjs';
const LEAD = ['dead', 'no_site', 'social_only', 'outdated'];
const nameKey = s => String(s).toLowerCase().split(',')[0].replace(/[^a-zа-яё0-9]+/gi, ' ').trim();
const digits = p => String(p).replace(/\D/g, '');
const has = (lead, re) => lead.site.reasons.some(r => re.test(r));

// Государственные, муниципальные и коммунальные организации сайт у частника не купят.
// По карточке форму собственности не узнать, поэтому судим по названию и рубрикам:
// STATE — явные признаки, STATE_LIKE — название как у городской службы (может оказаться частной фирмой).
const STATE = /(^|[^а-яёa-z])(муп|гуп|фгуп|гбу|мбу|мку|гку|фгбу|гау|мау|оао|пао)([^а-яёa-z]|$)|водоканал|горгаз|газпром|россети|ростелеком|теплосет|горводо|горэлектро|горсвет|энергосбыт|коммун|жилищн|жкх|жэу|жэк|тсж|тсн|управляющая компания|эксплуатационн|администраци|министерств|департамент|vodokanal|gorgaz|kommun|municipal|housing authority|public utilit/i;
const STATE_LIKE = /(^|[^а-яёa-z])(городск|муниципальн|государствен|республиканск|областн|районн|единая|федеральн)[а-яё]*\s|энергосеть|энергосет|теплоэнерго|электросет|energoset|gorodsk/i;

export function ownership(lead) {
  const text = [lead.name, ...(lead.categories || [])].join(' · ');
  return STATE.test(text) ? 'state' : STATE_LIKE.test(lead.name) ? 'state_like' : 'private';
}

// Магазины, склады и производства попадают в выдачу по услугам, но им нужен каталог, а не сайт-визитка.
const TRADE = /магазин|гипермаркет|супермаркет|склад|торгов|оптов|производствен|завод|фабрик|\bshop\b|store|wholesale|warehouse|factory/i;

function need(lead) {
  const st = lead.site.status, low = lead.site.confidence === 'low';
  if (st === 'dead') {
    if (low) return [0.45, L('Сайт не ответил, но это могло быть случайно: проверь вручную')];
    return [1, has(lead, /^parked:.*ист[её]к|^dns_not_found/) ? L('Домен истёк или не существует: сайта нет, хотя ссылка в карточке висит') : L('Сайт из карточки не открывается')];
  }
  if (st === 'no_site') return [0.9, L('Сайта нет совсем')];
  if (st === 'social_only') return [0.8, L('Вместо сайта соцсети или мессенджер')];
  if (has(lead, /^builder_subdomain/)) return [0.6, L('Страница на бесплатном конструкторе, своего домена нет')];
  const old = lead.site.reasons.map(r => +(r.match(/^copyright_(\d+)/)?.[1] || 0)).find(Boolean);
  const strong = has(lead, /^no_https|^https_broken/) && has(lead, /^no_mobile_viewport/) || (old && new Date().getFullYear() - old >= 8);
  return strong ? [0.7, old ? L('Сайт не обновляли с {year} года', { year: old }) : L('Сайт без https и без мобильной версии')] : [0.45, L('Сайт рабочий, устарел только частично')];
}

function alive(lead) {
  if (lead.closed) return [0, L('Карточка помечена как закрытая')];
  const n = lead.reviewCount || 0;
  let v = n >= 30 ? 1 : n >= 10 ? 0.9 : n >= 3 ? 0.75 : n >= 1 ? 0.55 : 0.35;
  let t = n ? P(n, '{n} отзыв|{n} отзыва|{n} отзывов') + (lead.rating ? L(', рейтинг {rating}', { rating: (+lead.rating).toFixed(1) }) : '') : L('Отзывов нет');
  if (!n && lead.site.status === 'dead') { v = 0.2; t = L('Отзывов нет и сайт заброшен: возможно, бизнес закрылся'); }
  else if (!n && (lead.photoCount || 0) >= 5) { v = 0.5; t = L('Отзывов нет, но карточку ведут: в ней есть фото'); }
  else if (!n) t = L('Отзывов нет: неясно, работает ли бизнес');
  return [v, t];
}

function fit(lead, sameName) {
  const own = ownership(lead);
  if (own === 'state') return [0.05, L('Государственная или коммунальная организация')];
  const phones = (lead.phones || []).map(digits);
  if ((lead.branchCount || 0) >= 3 || sameName >= 3 || phones.some(p => /^8?800/.test(p))) return [0.1, L('Сеть или крупная компания: решение принимают не на месте')];
  if ((lead.reviewCount || 0) >= 500) return [0.3, L('Очень много отзывов: это крупный бизнес')];
  if (own === 'state_like') return [0.4, L('Название как у городской службы: возможно, не частный бизнес')];
  if (TRADE.test(lead.name)) return [0.6, L('Магазин, склад или производство: нужен каталог, а не сайт-визитка')];
  if (lead.branchCount === 2 || sameName === 2) return [0.8, L('Два филиала: небольшой бизнес')];
  return [1, L('Небольшой частный бизнес')];
}

function reach(lead) {
  const phones = (lead.phones || []).map(digits);
  const messenger = (lead.urls || []).some(u => /wa\.me|whatsapp|t\.me|telegram/.test(u));
  const mobile = phones.some(p => /^[78]?9\d{9}$/.test(p));
  const abroad = (lead.phones || []).some(p => String(p).trim().startsWith('+') && !String(p).trim().startsWith('+7'));
  if (messenger) return [mobile ? 1 : 0.95, L('Есть WhatsApp или Telegram: можно написать')];
  if (mobile) return [0.85, L('Мобильный номер: скорее всего, ответит владелец')];
  if (abroad) return [0.75, L('Есть телефон: можно позвонить или написать на этот номер')];
  if (phones.length) return [0.6, L('Только городской телефон: придётся звонить')];
  if (lead.emails?.length) return [0.5, L('Из контактов только почта')];
  return [0.1, L('Нет ни телефона, ни мессенджера')];
}

const N_ = s => s;   // пометка строки для словаря; переводится в момент расчёта
const PARTS = [['need', N_('Нужен сайт'), need], ['alive', N_('Бизнес работает'), alive], ['fit', N_('Наш клиент'), fit], ['reach', N_('Легко связаться'), reach]];

export function scoreLead(lead, sameName = 1) {
  if (!LEAD.includes(lead.site?.status)) return { score: 0, tier: 'none', parts: [] };
  const parts = PARTS.map(([key, label, fn]) => { const [value, text] = fn(lead, sameName); return { key, label: L(label), value, text }; });
  const score = Math.round(100 * parts.reduce((p, x) => p * x.value, 1));
  return { score, tier: score >= 55 ? 'hot' : score >= 30 ? 'warm' : 'cold', parts };
}

export function scoreAll(leads) {
  const names = new Map();
  for (const l of leads) names.set(nameKey(l.name), (names.get(nameKey(l.name)) || 0) + 1);
  for (const l of leads) l.buy = scoreLead(l, names.get(nameKey(l.name)));
  return leads;
}
