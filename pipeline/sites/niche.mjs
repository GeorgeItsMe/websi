// Ниша -> набор текстов, услуг, цветов и заданий на фото («пак»).
// Порядок поиска: готовый пак из niches/, сохранённый сгенерированный пак, генерация через Claude, универсальный запасной.
// Во всех паках одно правило: только то, что верно для любой компании ниши. Цены, сроки, гарантии и годы работы не выдумываем.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { DATA, ready } from '../lib/config.mjs';
import { askJson } from '../lib/claude.mjs';
import { LANGS, isLang } from '../lib/i18n.mjs';
import { siteStrings } from './locale.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));

// Готовые сочетания цветов: Claude выбирает одно из них, а не придумывает оттенки. Контраст проверен заранее.
export const PALETTES = {
  warm:     { ink: '#16233b', accent: '#b9562f', paper: '#f6f2ea', tint: '#ece5d8' },
  wine:     { ink: '#1b1310', accent: '#a5263a', paper: '#f4ede3', tint: '#fbf7f1', dark: '#16100d', dark2: '#211712', gold: '#d6a75c' },
  forest:   { ink: '#16261d', accent: '#2f7a4f', paper: '#f3f5ee', tint: '#e6ebdd' },
  ocean:    { ink: '#10243a', accent: '#1f6fb5', paper: '#f2f6fa', tint: '#e2ebf3' },
  graphite: { ink: '#1c1d21', accent: '#c2410c', paper: '#f5f5f3', tint: '#e9e9e5' },
  plum:     { ink: '#231a2e', accent: '#8b3fa0', paper: '#f7f3f8', tint: '#ece3ef' },
  sand:     { ink: '#2a2118', accent: '#96631f', paper: '#f8f4ec', tint: '#eee6d6' },
  mint:     { ink: '#12302f', accent: '#0d7d72', paper: '#f1f7f5', tint: '#dfeeea' },
};
export const slugify = s => String(s).toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'niche';

let packsCache = null;
export async function filePacks() {
  if (!packsCache) packsCache = await Promise.all(fs.readdirSync(path.join(DIR, 'niches')).filter(f => f.endsWith('.mjs')).sort().map(f => import('./niches/' + f).then(m => m.default)));
  return packsCache;
}
// Сохранённые паки: свой файл на каждый язык сайта.
const cachedFile = (slug, lang = 'ru') => path.join(DATA, 'niches', slug + (lang === 'ru' ? '' : '.' + lang) + '.json');
export function cachedPack(query, lang = 'ru') { try { return JSON.parse(fs.readFileSync(cachedFile(slugify(query), lang), 'utf8')); } catch { return null; } }

// Запасной пак без Claude: ничего, кроме формулировок, верных для любого бизнеса. Услуги берутся из рубрик карточки.
export function genericPack(query = '', lang = 'ru') {
  const T = siteStrings(lang);
  return {
    key: 'generic', kind: 'service', generic: true, lang: T.lang, colors: PALETTES.warm, photos: {},
    what: String(query || T('genericWhat')).toLowerCase(),
    hero: { title: ['{What}', '{inCity}'], sub: T('genericSub') },
    band: '', services: [],
    steps: [[T('genericStep1'), T('genericStep1Text')], [T('genericStep2'), T('genericStep2Text')], [T('genericStep3'), T('genericStep3Text')]],
    formTitle: T('genericFormTitle'), formHint: T('genericFormHint'),
  };
}

const SCHEMA = (() => {
  const str = { type: 'string' }; const pair = { type: 'array', items: str };
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  return obj({
    kind: { type: 'string', enum: ['service', 'venue'] },
    palette: { type: 'string', enum: Object.keys(PALETTES) },
    what: str, hero: obj({ title: pair, sub: str }), band: str,
    services: { type: 'array', items: obj({ title: str, text: str, photo: str }) },
    steps: { type: 'array', items: obj({ title: str, text: str }) },
    formTitle: str, formHint: str, aboutText: pair,
    ui: obj({ cta: str, nav: pair, servicesLabel: str, servicesTitle: pair, servicesNote: str, servicesCta: str, bandLabel: str, bandTitle: str, bandCta: str, visitLabel: str, visitTitle: str, visitText: str }),
    photoStyle: str, photoPrompts: obj({ hero: str, about: str, about2: str, band: str }),
  });
})();

const SYSTEM = `Ты готовишь набор текстов для одностраничного сайта местного бизнеса. Один и тот же набор подставят в сайты разных компаний одной ниши, поэтому в нём может быть только то, что верно для любой такой компании.

Чего в наборе быть не может: цен, сроков («за час», «за день»), гарантий, лет работы, числа клиентов, наград, слов «лучший», «№1», «самый», имён людей, названий компаний и городов, обещаний круглосуточной работы или выезда. Отзывы и истории не сочиняй.

Язык текстов назван в запросе. Пиши на нём так, как пишет о себе небольшой местный бизнес в стране этого языка: вежливое обращение к посетителю (в русском «вы», в немецком Sie, во французском vous, в турецком siz, в японском стиль です・ます и так далее), короткие ясные предложения, без канцелярита и восклицательных знаков. Это не перевод с русского: формулировки должны звучать естественно для носителя.

Поля:
- kind: «venue», если клиент приходит в заведение (кафе, ресторан, салон, студия, клиника, магазин); «service», если работу делают на выезде или под заказ (мастера, ремонт, перевозки, услуги для бизнеса).
- palette: подходящее по настроению сочетание цветов: warm — тёплый нейтральный с терракотой, wine — тёмное дерево и гранат, forest — зелёный, ocean — синий, graphite — графит с оранжевым, plum — сливовый, sand — песочный, mint — бирюзовый.
- what: чем занимается такая компания, 1–3 слова в словарной форме, со строчной буквы там, где язык это допускает («ремонт обуви», «shoe repair», «Schuhreparatur»).
- hero.title: заголовок из двух частей, вместе до 6 слов; вторая часть — смысловой акцент. hero.sub: одно-два предложения о том, с чем сюда обращаются и как связаться.
- band: одна фраза до 12 слов для полосы поверх широкого фото.
- services: ровно 6 типичных услуг или позиций ниши. title — 1–3 слова, text — одно предложение о сути без обещаний. photo — описание фотографии для этой позиции на английском: предмет съёмки крупно, без людей и текста.
- steps: ровно 3 шага, как клиент получает услугу, от обращения до результата.
- formTitle: заголовок формы заявки. formHint: пример того, что написать, начиная со слова «Например» на языке текстов и двоеточия.
- aboutText: ровно 2 предложения-абзаца для блока «О нас»: чем занимаются и как обратиться.
- ui: подписи интерфейса на языке текстов. cta — главная кнопка (2–3 слова). nav — ровно 3 пункта меню: раздел услуг, «О нас», контакты. servicesLabel — короткая надпись над разделом услуг (по смыслу «Услуги» или «Меню»), servicesTitle — его заголовок из двух частей, servicesNote — одно предложение под ним, servicesCta — кнопка под списком. bandLabel и bandTitle — надпись и заголовок полосы с фото, bandCta — кнопка в ней. visitLabel, visitTitle, visitText — блок контактов.
- photoStyle: общий стиль фотографий ниши на английском, одно-два предложения: жанр съёмки, свет, фон. Закончи словами «No text, no logos, no watermarks.»
- photoPrompts: что изображено на каждом фото, на английском, одно предложение. hero — главный кадр ниши; about и about2 — детали работы или обстановки; band — широкий атмосферный кадр. Лица людей не показывай: руки, спина или предметы.`;

export async function generatePack(query, sample = {}, lang = 'ru') {
  const user = `Язык текстов: ${LANGS[lang].english} (${LANGS[lang].name}).\nНиша (так её ввели в поиск по картам): «${query}».` +
    (sample.categories?.length ? `\nРубрики компаний из выдачи: ${sample.categories.slice(0, 20).join('; ')}.` : '') +
    (sample.names?.length ? `\nПримеры названий из выдачи (только чтобы понять нишу, в тексты не переносить): ${sample.names.slice(0, 8).join('; ')}.` : '');
  const raw = await askJson({ system: SYSTEM, user, schema: SCHEMA });
  const pack = normalize(raw, query, lang);
  fs.mkdirSync(path.dirname(cachedFile(pack.slug, lang)), { recursive: true });
  fs.writeFileSync(cachedFile(pack.slug, lang), JSON.stringify(pack, null, 1));
  return pack;
}

// Ответ Claude -> пак того же вида, что и файлы в niches/. Лишнее обрезаем, недостающее добираем из запасного.
export function normalize(raw, query, lang = 'ru') {
  const g = genericPack(query, lang); const two = (a, d) => Array.isArray(a) && a.length >= 2 ? [String(a[0]), String(a[1])] : d;
  const text = (v, d = '') => typeof v === 'string' && v.trim() ? v.trim() : d;
  const slug = slugify(query);
  const services = (raw.services || []).filter(s => text(s?.title)).slice(0, 6);
  return {
    key: 'ai-' + slug + (lang === 'ru' ? '' : '-' + lang), slug, query, lang, kind: raw.kind === 'venue' ? 'venue' : 'service', generated: true,
    colors: PALETTES[raw.palette] || PALETTES.warm, palette: PALETTES[raw.palette] ? raw.palette : 'warm', photos: {},
    what: text(raw.what, g.what),
    hero: { title: two(raw.hero?.title, g.hero.title), sub: text(raw.hero?.sub, g.hero.sub) },
    band: text(raw.band),
    services: services.map(s => [text(s.title), text(s.text)]),
    steps: (raw.steps || []).filter(s => text(s?.title)).slice(0, 3).map(s => [text(s.title), text(s.text)]),
    formTitle: text(raw.formTitle, g.formTitle), formHint: text(raw.formHint, g.formHint),
    aboutText: Array.isArray(raw.aboutText) ? raw.aboutText.map(t => text(t)).filter(Boolean).slice(0, 3) : undefined,
    ui: Object.fromEntries(Object.entries(raw.ui || {}).filter(([, v]) => Array.isArray(v) ? v.length : text(v))),
    photoStyle: text(raw.photoStyle),
    photoPrompts: { ...Object.fromEntries(Object.entries(raw.photoPrompts || {}).filter(([, v]) => text(v))), services: Object.fromEntries(services.filter(s => text(s.photo)).map(s => [slugId(s.title), text(s.photo)])) },
  };
}

// Латинский идентификатор для имён файлов и слотов фото.
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
export const slugId = s => String(s).toLowerCase().replace(/[а-яё]/g, c => TR[c] ?? '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';

// Пак для лида на нужном языке сайта. allowGenerate — можно ли тратить запрос к Claude, если готового пака нет.
// Готовые паки из niches/ написаны по-русски и подходят только русским сайтам.
export async function resolvePack({ run = {}, lead = {}, nicheKey, allowGenerate = true, sample, lang = run.lang } = {}) {
  lang = isLang(lang) ? lang : 'ru';
  const packs = (await filePacks()).filter(p => (p.lang || 'ru') === lang);
  if (nicheKey && nicheKey !== 'auto') {
    const p = packs.find(n => n.key === nicheKey); if (p) return p;
    if (nicheKey === 'generic') return genericPack(run.niche, lang);
    throw new Error(`Нет ниши «${nicheKey}». Есть: ${packs.map(n => n.key).join(', ')}`);
  }
  const hay = [run.niche, lead.name, ...(lead.categories || [])].filter(Boolean).join(' ');
  const hit = packs.find(n => n.match?.test(hay)); if (hit) return hit;
  const query = run.niche || lead.categories?.[0] || '';
  if (query) {
    const cached = cachedPack(query, lang); if (cached) return cached;
    if (allowGenerate && ready().claude) return generatePack(query, sample, lang);
  }
  return genericPack(query, lang);
}

export async function listPacks() {
  const files = (await filePacks()).map(p => ({ key: p.key, what: p.what, kind: p.kind || 'service', source: 'file' }));
  let gen = []; try { gen = fs.readdirSync(path.join(DATA, 'niches')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DATA, 'niches', f), 'utf8'))).map(p => ({ key: p.key, what: p.what, kind: p.kind, source: 'ai', query: p.query })); } catch {}
  return [...files, ...gen];
}
