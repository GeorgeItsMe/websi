// Первое сообщение владельцу бизнеса: текст и ссылки, по которым его отправляет сам человек.
// Автоматической рассылки нет намеренно: каждое сообщение уходит руками, по одному.
// Язык сообщения — язык сайта (то есть бизнеса), а не язык кабинета.
import { cfg } from '../lib/config.mjs';
import { askJson } from '../lib/claude.mjs';
import { LANGS, isLang } from '../lib/i18n.mjs';
import { siteStrings } from './locale.mjs';

const digits = s => String(s || '').replace(/\D/g, '');
const langOf = site => isLang(site?.lang) ? site.lang : 'ru';

export function draft({ lead, site }) {
  const T = siteStrings(langOf(site));
  const brand = lead.sources?.google ? lead.name.trim() : lead.name.split(',')[0].trim();
  const name = cfg('STUDIO_NAME'), contact = cfg('STUDIO_CONTACT'); const url = site?.publishedUrl || '';
  const src = lead.sources?.gis2 ? 'gis2' : lead.sources?.google ? 'google' : 'yandex';
  const why = T('out_why_' + (['no_site', 'social_only', 'dead', 'outdated'].includes(lead.site?.status) ? lead.site.status : 'other'));
  const text = [
    [T('out_hello'), name && T('out_me', { name }), T('out_found_' + src, { brand, why })].filter(Boolean).join(' '),
    T('out_made', { url: url || T('out_noLink') }), T('out_draft'), T('out_close'),
    contact ? T('out_contact', { contact }) : '',
  ].filter(Boolean).join('\n\n');
  return { text, lang: T.lang, ...links(lead, text, T('out_subject')), needs: [!url && 'publish', !name && 'name'].filter(Boolean) };
}

// Куда можно написать этой компании: только каналы из её карточки. kind — вид канала, подпись даёт кабинет.
// guess: номер взят из карточки, и мы не знаем, есть ли на нём этот мессенджер.
export function links(lead, text, subject = '') {
  const urls = lead.urls || []; const q = encodeURIComponent(text);
  const waUrl = urls.find(u => /wa\.me|whatsapp/.test(u)); const wa = waUrl ? digits(waUrl.split('?')[0]) : '';
  const tgUrl = urls.find(u => /t\.me\//.test(u)) || ''; const tgName = /t\.me\/(\+?[A-Za-z0-9_]+)/.exec(tgUrl)?.[1] || '';
  // Международная запись номера: российские 8… приводим к 7…, у остальных берём только номера с «+».
  const intl = (lead.phones || []).map(p => { const d = digits(p); return /^8\d{10}$/.test(d) ? '7' + d.slice(1) : /^7\d{10}$/.test(d) || String(p).trim().startsWith('+') ? d : ''; }).filter(Boolean);
  const ruMobile = intl.find(d => /^79\d{9}$/.test(d)); const any = ruMobile || intl.find(d => !/^7[348]\d{9}$/.test(d)) || '';
  return {
    channels: [
      wa && { kind: 'wa', url: `https://wa.me/${wa}?text=${q}` },
      tgName && { kind: 'tg', url: `https://t.me/${tgName}${tgName.startsWith('+') ? '' : '?text=' + q}` },
      !wa && any && { kind: 'wa', url: `https://wa.me/${any}?text=${q}`, guess: true },
      any && { kind: 'sms', url: `sms:+${any}?&body=${q}` },
      (lead.emails || [])[0] && { kind: 'mail', url: `mailto:${lead.emails[0]}?subject=${encodeURIComponent(subject)}&body=${q}` },
      (lead.phones || [])[0] && { kind: 'tel', url: 'tel:' + (intl[0] ? '+' + intl[0] : digits(lead.phones[0])) },
    ].filter(Boolean),
  };
}

// Вариант от Claude: тот же смысл своими словами, чтобы сообщения разным компаниям не были под копирку.
export async function draftAi({ lead, site }) {
  const base = draft({ lead, site }); const lang = LANGS[base.lang];
  const system = `Ты помогаешь веб-мастеру написать первое сообщение владельцу местного бизнеса с предложением готового сайта. Перепиши черновик своими словами на том же языке, на котором он написан.

Сохрани: приветствие, имя отправителя, откуда он узнал о компании, что именно не так с сайтом, ссылку на готовый вариант (без изменений, символ в символ), что тексты и фото предварительные, и право не отвечать. Не добавляй цен, сроков, обещаний результата и фактов о компании, которых нет в черновике. Не дави и не торопи.

Тон: вежливо, по-человечески, с уважительным обращением, принятым в этом языке, без восклицательных знаков после первого приветствия, без рекламных штампов и смайликов. Три-четыре коротких абзаца, как в мессенджере.`;
  const out = await askJson({ system, user: `Язык сообщения: ${lang.english} (${lang.name}).\nКомпания: ${lead.name}. Рубрики: ${(lead.categories || []).slice(0, 4).join(', ')}.\n\nЧерновик:\n${base.text}`, effort: 'low',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } });
  const text = String(out.text || '').trim();
  // Ссылку модель обязана сохранить; если потеряла — возвращаем исходный черновик.
  if (!text || (site?.publishedUrl && !text.includes(site.publishedUrl))) return base;
  return { text, lang: base.lang, ...links(lead, text), needs: base.needs };
}
