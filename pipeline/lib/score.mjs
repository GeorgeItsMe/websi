// Этап 3: кому писать первым. Это порядок обзвона, а не вероятность продажи:
// по карточке на картах вероятность не посчитать, а настоящих сделок для калибровки пока нет.
//
// Приоритет = нужен ли сайт × жив ли бизнес × наш ли это клиент × легко ли связаться.
// Множители, а не сумма: один провал (госкомпания, сеть, нет контактов) обнуляет лид,
// и его нельзя «перекрыть» сотней отзывов. Каждый множитель от 0 до 1 и объясняется словами.
const LEAD = ['dead', 'no_site', 'social_only', 'outdated'];
const nameKey = s => String(s).toLowerCase().split(',')[0].replace(/[^a-zа-яё0-9]+/gi, ' ').trim();
const digits = p => String(p).replace(/\D/g, '');
const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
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
    if (low) return [0.45, 'Сайт не ответил, но это могло быть случайно: проверь вручную'];
    return [1, has(lead, /^parked:.*ист[её]к|^dns_not_found/) ? 'Домен истёк или не существует: сайта нет, хотя ссылка в карточке висит' : 'Сайт из карточки не открывается'];
  }
  if (st === 'no_site') return [0.9, 'Сайта нет совсем'];
  if (st === 'social_only') return [0.8, 'Вместо сайта соцсети или мессенджер'];
  if (has(lead, /^builder_subdomain/)) return [0.6, 'Страница на бесплатном конструкторе, своего домена нет'];
  const old = lead.site.reasons.map(r => +(r.match(/^copyright_(\d+)/)?.[1] || 0)).find(Boolean);
  const strong = has(lead, /^no_https|^https_broken/) && has(lead, /^no_mobile_viewport/) || (old && new Date().getFullYear() - old >= 8);
  return strong ? [0.7, old ? `Сайт не обновляли с ${old} года` : 'Сайт без https и без мобильной версии'] : [0.45, 'Сайт рабочий, устарел только частично'];
}

function alive(lead) {
  if (lead.closed) return [0, 'Карточка помечена как закрытая'];
  const n = lead.reviewCount || 0;
  let v = n >= 30 ? 1 : n >= 10 ? 0.9 : n >= 3 ? 0.75 : n >= 1 ? 0.55 : 0.35;
  let t = n ? `${n} ${plural(n, 'отзыв', 'отзыва', 'отзывов')}${lead.rating ? ', рейтинг ' + (+lead.rating).toFixed(1) : ''}` : 'Отзывов нет';
  if (!n && lead.site.status === 'dead') { v = 0.2; t = 'Отзывов нет и сайт заброшен: возможно, бизнес закрылся'; }
  else if (!n && (lead.photoCount || 0) >= 5) { v = 0.5; t = 'Отзывов нет, но карточку ведут: в ней есть фото'; }
  else if (!n) t += ': неясно, работает ли бизнес';
  return [v, t];
}

function fit(lead, sameName) {
  const own = ownership(lead);
  if (own === 'state') return [0.05, 'Государственная или коммунальная организация'];
  const phones = (lead.phones || []).map(digits);
  if ((lead.branchCount || 0) >= 3 || sameName >= 3 || phones.some(p => /^8?800/.test(p))) return [0.1, 'Сеть или крупная компания: решение принимают не на месте'];
  if ((lead.reviewCount || 0) >= 500) return [0.3, 'Очень много отзывов: это крупный бизнес'];
  if (own === 'state_like') return [0.4, 'Название как у городской службы: возможно, не частный бизнес'];
  if (TRADE.test(lead.name)) return [0.6, 'Магазин, склад или производство: нужен каталог, а не сайт-визитка'];
  if (lead.branchCount === 2 || sameName === 2) return [0.8, 'Два филиала: небольшой бизнес'];
  return [1, 'Небольшой частный бизнес'];
}

function reach(lead) {
  const phones = (lead.phones || []).map(digits);
  const messenger = (lead.urls || []).some(u => /wa\.me|whatsapp|t\.me|telegram/.test(u));
  const mobile = phones.some(p => /^[78]?9\d{9}$/.test(p));
  if (messenger) return [mobile ? 1 : 0.95, 'Есть WhatsApp или Telegram: можно написать'];
  if (mobile) return [0.85, 'Мобильный номер: скорее всего, ответит владелец'];
  if (phones.length) return [0.6, 'Только городской телефон: придётся звонить'];
  if (lead.emails?.length) return [0.5, 'Из контактов только почта'];
  return [0.1, 'Нет ни телефона, ни мессенджера'];
}

const PARTS = [['need', 'Нужен сайт', need], ['alive', 'Бизнес работает', alive], ['fit', 'Наш клиент', fit], ['reach', 'Легко связаться', reach]];

export function scoreLead(lead, sameName = 1) {
  if (!LEAD.includes(lead.site?.status)) return { score: 0, tier: 'none', parts: [] };
  const parts = PARTS.map(([key, label, fn]) => { const [value, text] = fn(lead, sameName); return { key, label, value, text }; });
  const score = Math.round(100 * parts.reduce((p, x) => p * x.value, 1));
  return { score, tier: score >= 55 ? 'hot' : score >= 30 ? 'warm' : 'cold', parts };
}

export function scoreAll(leads) {
  const names = new Map();
  for (const l of leads) names.set(nameKey(l.name), (names.get(nameKey(l.name)) || 0) + 1);
  for (const l of leads) l.buy = scoreLead(l, names.get(nameKey(l.name)));
  return leads;
}
