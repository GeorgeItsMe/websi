// Общие части кабинета: значки, язык интерфейса, запросы к серверу, уведомления, окна настроек и сообщения владельцу.
// Обычный скрипт без сборки: подключается первым в <body> на каждой странице кабинета.
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><defs>
  <symbol id="m-yandex" viewBox="0 0 24 24"><rect width="24" height="24" rx="6.5" fill="#fff"/><rect x=".5" y=".5" width="23" height="23" rx="6" fill="none" stroke="#000" stroke-opacity=".1"/><path fill="#fc3f1d" d="M12 4.2c-3.4 0-6.1 2.7-6.1 6 0 2.5 1.3 4.1 3 5.5 1.5 1.3 2.6 2.4 3.1 4.3.5-1.9 1.6-3 3.1-4.3 1.7-1.4 3-3 3-5.5 0-3.3-2.7-6-6.1-6z"/><circle cx="12" cy="10.2" r="2.15" fill="#fff"/></symbol>
  <symbol id="m-2gis" viewBox="0 0 24 24"><clipPath id="g2c"><rect width="24" height="24" rx="6.5"/></clipPath><g clip-path="url(#g2c)"><rect width="24" height="24" fill="#19aa1e"/><path fill="#ffb919" d="M0 0h24v7.6L0 4.4z"/><path fill="#82d714" d="M0 19.4 24 17.6V24H0z"/><path fill="#fff" d="M0 4.1l24 3.2v1.3L0 5.4zM0 19.1l24-1.8v1.3L0 20.4z"/><path fill="#0073fa" stroke="#fff" stroke-width="1.3" d="M12 5.6a5 5 0 0 1 5 5c0 2.3-1.5 3.3-2.6 4-.9.6-1.2 1.4-1.2 3.3v2.4h-2.4v-2.4c0-1.9-.3-2.7-1.2-3.3-1.1-.7-2.6-1.7-2.6-4a5 5 0 0 1 5-5z"/></g></symbol>
  <symbol id="m-google" viewBox="0 0 24 24"><rect width="24" height="24" rx="6.5" fill="#fff"/><rect x=".5" y=".5" width="23" height="23" rx="6" fill="none" stroke="#000" stroke-opacity=".1"/><clipPath id="gmp"><path d="M12 4.2a5.6 5.6 0 0 0-5.6 5.6c0 4 5.6 10 5.6 10s5.6-6 5.6-10A5.6 5.6 0 0 0 12 4.2z"/></clipPath><g clip-path="url(#gmp)"><rect x="6" y="4" width="6" height="6" fill="#ea4335"/><rect x="12" y="4" width="6" height="6" fill="#4285f4"/><rect x="6" y="10" width="6" height="10" fill="#fbbc04"/><rect x="12" y="10" width="6" height="10" fill="#34a853"/></g><circle cx="12" cy="9.8" r="2" fill="#fff"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>
  <symbol id="i-users" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></symbol>
  <symbol id="i-site" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/></symbol>
  <symbol id="i-msg" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></symbol>
  <symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></symbol>
  <symbol id="i-card" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/></symbol>
  <symbol id="i-down" viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
  <symbol id="i-up" viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></symbol>
  <symbol id="i-dn" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
  <symbol id="i-ext" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M11 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4"/></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></symbol>
  <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3 8 9 6 9-6"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
  <symbol id="i-tag" viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8L3 12z"/><path d="M7.5 7.5h.01"/></symbol>
  <symbol id="i-spark" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></symbol>
  <symbol id="i-off" viewBox="0 0 24 24"><path d="M3 3l18 18M8.5 5.6A9 9 0 0 1 21 12a9 9 0 0 1-1.6 5.1M5.6 8.5A9 9 0 0 0 12 21a9 9 0 0 0 3.5-.7"/></symbol>
  <symbol id="i-none" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" stroke-dasharray="3 3"/><path d="M9 10l6 6M15 10l-6 6"/></symbol>
  <symbol id="i-old" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
  <symbol id="i-ok" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></symbol>
  <symbol id="i-q" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></symbol>
  <symbol id="i-chev" viewBox="0 0 24 24"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></symbol>
  <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></symbol>
  <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></symbol>
  <symbol id="i-flame" viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-1.6.6-2.8 1.5-3.8.3 1.4 1 2.1 1.8 2.3C10 9 10.5 6 12 3z"/></symbol>
  <symbol id="i-chk" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="m12 2.5 2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8L12 2.5z"/></symbol>

  <symbol id="i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></symbol>
  <symbol id="i-undo" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7z"/></symbol>
  <symbol id="i-image" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></symbol>
  <symbol id="i-upload" viewBox="0 0 24 24"><path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/></symbol>
  <symbol id="i-desktop" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></symbol>
  <symbol id="i-mobile" viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></symbol>
  <symbol id="i-back" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></symbol>
  <symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></symbol>
  <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.9-3M4 5v4h4M4 13a8 8 0 0 0 14.9 3M20 19v-4h-4"/></symbol>
  <symbol id="i-stop" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></symbol>
  <symbol id="i-layout" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18M9 10v10"/></symbol>
  <symbol id="i-text" viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h9"/></symbol>
</defs></svg>`);
document.documentElement.dataset.theme = localStorage.getItem('websi-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

// ── язык интерфейса ──
// Русский — исходный: строка в коде и есть ключ словаря i18n/<язык>.json. Тот же словарь читает сервер.
const LANG_NAMES = { ru: 'Русский', en: 'English', es: 'Español', pt: 'Português', de: 'Deutsch', fr: 'Français', tr: 'Türkçe', zh: '中文', ja: '日本語' };
const LANG = (() => { const saved = localStorage.getItem('websi-lang'), nav = (navigator.language || 'en').slice(0, 2).toLowerCase(); return LANG_NAMES[saved] ? saved : LANG_NAMES[nav] ? nav : 'en'; })();
document.cookie = `websi-lang=${LANG}; path=/; max-age=31536000; SameSite=Lax`;
document.documentElement.lang = LANG;
if (LANG !== 'ru') document.documentElement.classList.add('i18n-wait');
let DICT = {};
const i18nReady = LANG === 'ru' ? Promise.resolve() : fetch(`i18n/${LANG}.json`).then(r => r.ok ? r.json() : {}).then(d => { DICT = d; }).catch(() => {});
const N_ = s => s;   // пометка строки для словаря; переводится в момент показа через t()
const fillT = (s, p) => p ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in p ? p[k] : m) : String(s);
const t = (text, params) => { const s = DICT[text]; return fillT(s === undefined || s === '' ? text : s, params); };
// Формы числа записаны через «|» в порядке категорий языка: для русского — три формы, для английского — две.
const PLURAL = new Intl.PluralRules(LANG);
const CATS = ['zero', 'one', 'two', 'few', 'many', 'other'].filter(c => PLURAL.resolvedOptions().pluralCategories.includes(c));
const tn = (n, forms, params) => { const s = DICT[forms]; const list = String(s === undefined || s === '' ? forms : s).split('|'); return fillT(list[Math.min(Math.max(0, CATS.indexOf(PLURAL.select(n))), list.length - 1)], { n, ...params }); };
// Тексты прямо в разметке страницы: data-t — текст элемента, data-t-title / -ph / -aria — его атрибуты.
function applyI18n(root = document) {
  for (const el of root.querySelectorAll('[data-t]')) { el.dataset.t ||= el.textContent.trim(); el.textContent = t(el.dataset.t); }
  for (const [attr, name] of [['data-t-title', 'title'], ['data-t-ph', 'placeholder'], ['data-t-aria', 'aria-label']])
    for (const el of root.querySelectorAll(`[${attr}]`)) el.setAttribute(name, t(el.getAttribute(attr)));
  // Название продукта за пределами русского пишется латиницей.
  const mark = LANG === 'ru' ? null : document.querySelector('.logo svg.w');
  if (mark) { const w = document.createElement('span'); w.className = 'w wtext'; w.textContent = 'websi'; mark.replaceWith(w); }
  document.documentElement.classList.remove('i18n-wait');
}
const langSelect = () => `<select class="inp lang" id="lang" aria-label="Language" title="Language">${Object.entries(LANG_NAMES).map(([k, v]) => `<option value="${k}"${k === LANG ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
document.addEventListener('change', e => { if (e.target.id !== 'lang') return; localStorage.setItem('websi-lang', e.target.value); location.reload(); });
const fmtDate = (iso, opts = { day: 'numeric', month: 'long' }) => new Date(iso).toLocaleDateString(LANG, opts);

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
let toastTimer; function toast(text, ms = 3200) { let e = $('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.className = 'toast'; document.body.append(e); } e.textContent = text; e.classList.add('on'); clearTimeout(toastTimer); if (ms) toastTimer = setTimeout(() => e.classList.remove('on'), ms); }
function toggleTheme() { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('websi-theme', d.dataset.theme); }

// Запрос к серверу кабинета. Ошибка сервера превращается в Error с понятным текстом.
const OFFLINE = N_('Сервер кабинета не отвечает. Запусти его командой npm start.');
async function api(path, { method = 'GET', body, raw } = {}) {
  let res;
  try { res = await fetch(path, { method, headers: body !== undefined && !raw ? { 'content-type': 'application/json' } : raw?.type ? { 'content-type': raw.type } : {}, body: raw ? raw.data : body !== undefined ? JSON.stringify(body) : undefined }); }
  catch { throw new Error(t(OFFLINE)); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || t('Ошибка {status}', { status: res.status })), { code: data.code });
  return data;
}
// Долгая операция: сервер шлёт ход работы построчно, последняя строка — итог или ошибка.
async function run(path, body, onEvent = () => {}) {
  let res;
  try { res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }); }
  catch { throw new Error(t(OFFLINE)); }
  if (!res.ok || !res.body) { const d = await res.json().catch(() => ({})); throw Object.assign(new Error(d.error || t('Ошибка {status}', { status: res.status })), { code: d.code }); }
  const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '', last = null;
  for (;;) {
    const { value, done } = await reader.read(); if (value) buf += dec.decode(value, { stream: true });
    let nl; while ((nl = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1); if (!line) continue; const ev = JSON.parse(line); last = ev; if (ev.type === 'error') throw Object.assign(new Error(ev.message), { code: ev.code }); if (ev.type !== 'done') onEvent(ev); }
    if (done) break;
  }
  if (last?.type !== 'done') throw new Error(t('Связь с сервером оборвалась посреди операции.'));
  return last;
}

// ── окно поверх страницы ──
function modal(title, html, { wide = false, onClose } = {}) {
  const el = document.createElement('div'); el.className = 'modal';
  el.innerHTML = `<div class="mbox${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><div class="mhead"><b>${esc(title)}</b><button class="ib" data-close aria-label="${esc(t('Закрыть'))}">${ic('x')}</button></div><div class="mbody">${html}</div></div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', key, true); onClose?.(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.addEventListener('mousedown', e => { if (e.target === el) close(); });
  el.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', key, true); document.body.append(el);
  el.close = close; return el;
}

// ── настройки и ключи ──
// Пояснения содержат разметку (<code>), поэтому в словаре лежат целиком.
const GROUPS = [
  ['claude', N_('Claude: тексты и правки сайтов'), N_('Проще всего войти через терминал командой <code>ant auth login</code> — тогда ключ не нужен. Либо вставь ключ API.')],
  ['image', N_('Фото: генерация картинок'), N_('OpenAI Images и совместимые сервисы или YandexART. Без сервиса сайты собираются на готовых фото ниши или без фото.')],
  ['publish', N_('Публикация: хранилище S3'), N_('Любое S3-совместимое хранилище с публичным доступом: Cloudflare R2, AWS S3, Yandex Object Storage, Selectel. Без него сайт можно скачать архивом.')],
  ['studio', N_('О тебе'), N_('Подставляется в сообщения владельцам и в подвал сайтов.')],
];
async function openSettings(focus) {
  let st; try { st = await api('/api/settings'); } catch (e) { return toast(e.message); }
  const el = modal(t('Настройки и ключи'), '', { wide: true });
  const draw = () => {
    const provider = el.querySelector('[name=WEBSI_IMAGE_PROVIDER]')?.value ?? st.fields.find(f => f.key === 'WEBSI_IMAGE_PROVIDER').value;
    const field = f => {
      if (f.when && f.when !== provider) return '';
      const env = f.source === 'env' ? `<span class="chip">${esc(t('задано в окружении'))}</span>` : '';
      const input = f.options
        ? `<select class="inp" name="${f.key}">${f.options.map(o => `<option value="${esc(o)}"${(f.value || f.def) === o ? ' selected' : ''}>${esc(o || t('не подключать'))}</option>`).join('')}</select>`
        : `<input class="inp" name="${f.key}" ${f.secret ? 'type="password" autocomplete="off"' : ''} value="${f.secret ? '' : esc(f.value)}" placeholder="${f.secret ? esc(f.set ? t('задан, заканчивается на {tail}', { tail: f.tail }) : t('не задан')) : esc(f.def || '')}">`;
      return `<label class="frow"><span>${esc(f.label)}${env}</span>${input}${f.secret && f.set && f.source !== 'env' ? `<button type="button" class="lnkbtn" data-clear="${f.key}">${esc(t('Убрать ключ'))}</button>` : ''}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</label>`;
    };
    const dot = k => `<i class="dot${st.ready[k] ? ' on' : ''}"></i>`;
    el.querySelector('.mbody').innerHTML = `<p class="mnote">${t('Ключи хранятся в файле <code>.env</code> в папке проекта на этом компьютере. Кабинет отправляет их только самим сервисам.')}</p>
      <form id="setForm">${GROUPS.map(([g, title, note]) => `<fieldset class="fgroup" data-g="${g}"><legend>${g === 'studio' ? '' : dot(g)}${esc(t(title))}</legend><p>${t(note)}</p>${st.fields.filter(f => f.group === g).map(field).join('')}
        ${g === 'studio' ? '' : `<div class="fcheck"><button type="button" class="btn line sm" data-check="${g}">${esc(t('Проверить'))}</button><span class="cnote" data-note="${g}"></span></div>`}</fieldset>`).join('')}
      <div class="mfoot"><button type="button" class="btn ghost" data-close>${esc(t('Закрыть'))}</button><button class="btn pri">${esc(t('Сохранить'))}</button></div></form>`;
    if (focus) el.querySelector(`[data-g="${focus}"]`)?.scrollIntoView({ block: 'start' });
  };
  // Отправляем только то, что человек изменил: пустое поле секрета значит «оставить как есть».
  const collect = () => { const v = {}; for (const f of st.fields) { const i = el.querySelector(`[name="${f.key}"]`); if (!i) continue; if (f.secret) { if (i.value.trim()) v[f.key] = i.value.trim(); } else if (i.value !== (f.value || (f.options ? f.def : ''))) v[f.key] = i.value; } return v; };
  const save = async (extra = {}) => { st = await api('/api/settings', { method: 'POST', body: { values: { ...collect(), ...extra } } }); draw(); document.dispatchEvent(new CustomEvent('settings', { detail: st })); };
  el.addEventListener('change', async e => { if (e.target.name === 'WEBSI_IMAGE_PROVIDER') { try { await save(); } catch (err) { toast(err.message); } } });
  el.addEventListener('submit', async e => { e.preventDefault(); try { await save(); toast(t('Сохранено')); } catch (err) { toast(err.message); } });
  el.addEventListener('click', async e => {
    const clear = e.target.closest('[data-clear]'); if (clear) { try { await save({ [clear.dataset.clear]: '' }); toast(t('Ключ убран')); } catch (err) { toast(err.message); } return; }
    const chk = e.target.closest('[data-check]'); if (!chk) return;
    const g = chk.dataset.check; chk.disabled = true;
    const note = text => { const n = el.querySelector(`[data-note="${g}"]`); if (n) n.textContent = text; };
    try { await save(); note(t('Проверяю…')); const r = await api('/api/settings/check', { method: 'POST', body: { what: g } }); note((r.ok ? '✓ ' : '') + r.note); }
    catch (err) { note(err.message); } finally { const b = el.querySelector(`[data-check="${g}"]`); if (b) b.disabled = false; }
  });
  draw();
}

// ── сообщение владельцу бизнеса ──
const CHANNEL = { wa: ['msg', N_('WhatsApp')], tg: ['send', N_('Telegram')], sms: ['msg', N_('SMS')], mail: ['mail', N_('Почта')], tel: ['phone', N_('Позвонить')] };
async function openMessage(slug, { key, onSent } = {}) {
  let d; try { d = await api(`/api/sites/${slug}/message`); } catch (e) { return toast(e.message); }
  const el = modal(t('Сообщение владельцу'), '');
  const draw = () => {
    const warn = d.needs.includes('publish') ? `<p class="mwarn">${esc(t('Сайт ещё не опубликован, поэтому ссылки в сообщении нет. Открой редактор сайта и опубликуй его или вставь ссылку вручную.'))}</p>` : '';
    const langNote = d.lang && d.lang !== LANG ? `<p class="mnote">${esc(t('Сообщение написано на языке сайта: {lang}.', { lang: LANG_NAMES[d.lang] || d.lang }))}</p>` : '';
    el.querySelector('.mbody').innerHTML = `${warn}${langNote}<textarea class="inp msg" id="msgText" rows="11">${esc(d.text)}</textarea>
      <div class="mrow"><button class="btn line sm" data-act="copy">${ic('copy')}${esc(t('Скопировать'))}</button><button class="btn line sm" data-act="ai">${ic('spark')}${esc(t('Другими словами'))}</button><span class="sp"></span></div>
      <div class="sec" style="margin:14px 0 0"><h4>${esc(t('Отправить самому'))}</h4>${d.channels.map(c => { const [icon, name] = CHANNEL[c.kind] || ['ext', c.kind]; return `<a class="lnk" data-ch href="${esc(c.url)}" target="_blank" rel="noopener"><span class="k">${ic(icon)}</span><span class="u">${esc(t(name))}${c.guess ? ' — ' + esc(t('номер из карточки, мессенджера на нём может не быть')) : ''}</span>${ic('ext')}</a>`; }).join('') || `<p class="mnote">${esc(t('В карточке нет ни мессенджеров, ни телефона.'))}</p>`}</div>
      <p class="mnote">${esc(t('Кабинет ничего не рассылает сам: ссылка открывает мессенджер с готовым текстом, отправляешь ты.'))}</p>
      <div class="mfoot"><button class="btn ghost" data-close>${esc(t('Закрыть'))}</button>${key ? `<button class="btn pri" data-act="sent">${esc(t('Отметить: написал'))}</button>` : ''}</div>`;
  };
  // Ссылки мессенджеров собраны под исходный текст; если человек его поправил — подставляем его вариант.
  const withText = (url, text) => url.replace(/([?&](?:text|body)=)[^&]*/, (m, p) => p + encodeURIComponent(text));
  el.addEventListener('click', async e => {
    const ch = e.target.closest('[data-ch]'); if (ch) { ch.href = withText(ch.getAttribute('href'), $('msgText').value); return; }
    const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
    if (act === 'copy') { await navigator.clipboard?.writeText($('msgText').value); toast(t('Текст скопирован')); }
    if (act === 'ai') { const b = e.target.closest('button'); b.disabled = true; toast(t('Claude пишет вариант…'), 0); try { d = await api(`/api/sites/${slug}/message?ai=1`); draw(); toast(t('Готово')); } catch (err) { toast(err.message); b.disabled = false; } }
    if (act === 'sent') { try { await api('/api/leads/state', { method: 'POST', body: { key, stage: 'sent' } }); toast(t('Отмечено: написал')); onSent?.(); el.close(); } catch (err) { toast(err.message); } }
  });
  draw();
}
