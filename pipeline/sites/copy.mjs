// Тексты под конкретную компанию: Claude переписывает первый экран и блок «О нас» по данным карточки.
// Источник фактов один — карточка компании на картах. Всё, чего в ней нет, в текст не попадает.
import { askJson } from '../lib/claude.mjs';
import { updateContent, readSite } from './build.mjs';
import { LANGS, isLang, L } from '../lib/i18n.mjs';

const SYSTEM = `Ты пишешь тексты для одностраничного сайта местного бизнеса. Тебе дают данные карточки компании с карт и черновые тексты, общие для всей ниши. Перепиши черновик под эту компанию.

Единственный источник фактов — данные карточки. Используй название, тип заведения, рубрики, город и адрес так, чтобы текст был именно про эту компанию. Не добавляй ничего, чего в карточке нет: цен, сроков, гарантий, лет работы, наград, имён, числа клиентов, оценок вроде «лучший». Рейтинг и отзывы в тексты не вставляй — они показаны на сайте отдельно.

Язык текстов назван в запросе; черновик написан на нём же. Пиши так, как пишет о себе небольшой местный бизнес в стране этого языка: вежливое обращение к посетителю (в русском «вы», в немецком Sie, во французском vous и так далее), короткие ясные предложения, без восклицательных знаков и рекламных штампов.

Поля ответа:
- heroTitle: заголовок первого экрана из двух частей, вместе до 7 слов; вторая часть — смысловой акцент.
- heroSub: одно-два предложения под заголовком: с чем сюда обращаются и как связаться.
- about: два-три коротких абзаца блока «О нас». Первый называет компанию и чем она занимается.
- band: одна фраза до 12 слов для полосы поверх фото. Если в черновике её нет — верни пустую строку.
- seoDescription: описание страницы для поисковиков, до 160 знаков, с названием и городом.`;

const str = { type: 'string' }; const arr = { type: 'array', items: str };
const SCHEMA = { type: 'object', properties: { heroTitle: arr, heroSub: str, about: arr, band: str, seoDescription: str }, required: ['heroTitle', 'heroSub', 'about', 'band', 'seoDescription'], additionalProperties: false };

export async function personalize(slug, lead) {
  const { content } = readSite(slug);
  const card = { название: lead.name, рубрики: lead.categories || [], город: content.city, адрес: lead.address || '', 'часы работы': lead.hours || '',
    'есть WhatsApp': !!content.wa, 'есть Telegram': !!content.tg, 'филиалов': lead.branchCount || 1 };
  const draft = { heroTitle: content.hero.title, heroSub: content.hero.sub, about: content.about, band: content.band, услуги: content.services.map(s => s.title) };
  const lang = LANGS[isLang(content.lang) ? content.lang : 'ru'];
  const out = await askJson({ system: SYSTEM, schema: SCHEMA, user: `Язык текстов: ${lang.english} (${lang.name}).\n\nДанные карточки:\n${JSON.stringify(card, null, 1)}\n\nЧерновик:\n${JSON.stringify(draft, null, 1)}` });
  const clean = s => String(s || '').trim();
  await updateContent(slug, c => {
    if (out.heroTitle?.length >= 2 && out.heroTitle.every(clean)) c.hero.title = [clean(out.heroTitle[0]), clean(out.heroTitle[1])];
    if (clean(out.heroSub)) c.hero.sub = clean(out.heroSub);
    const about = (out.about || []).map(clean).filter(Boolean).slice(0, 3); if (about.length) c.about = about;
    if (c.band && clean(out.band)) c.band = clean(out.band);
    if (clean(out.seoDescription)) c.seo.description = clean(out.seoDescription).slice(0, 200);
  }, L('Тексты под компанию'));
}
