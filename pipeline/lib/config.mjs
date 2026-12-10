// Настройки и ключи. Источники по убыванию приоритета: переменные окружения, файл .env в корне проекта.
// Кабинет пишет только в .env (он в .gitignore) и никогда не отдаёт значения секретов в браузер —
// только признак «задан» и последние четыре символа.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { L } from './i18n.mjs';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = process.env.WEBSI_DATA || path.join(ROOT, 'pipeline', 'data');
const ENV_FILE = () => process.env.WEBSI_ENV_FILE || path.join(ROOT, '.env');

// group — блок в настройках; secret — значение не показываем; def — значение по умолчанию.
const N_ = s => s;   // пометка строки для словаря; переводится при выдаче в кабинет
export const KEYS = {
  ANTHROPIC_API_KEY:   { group: 'claude', secret: true,  label: N_('Ключ Claude API'), hint: N_('console.anthropic.com → API keys. Можно не задавать, если выполнен ant auth login.') },
  ANTHROPIC_BASE_URL:  { group: 'claude', label: N_('Адрес API (если через шлюз)'), hint: N_('Оставь пустым для api.anthropic.com') },
  WEBSI_MODEL:         { group: 'claude', label: N_('Модель'), def: 'claude-opus-5-5' },
  WEBSI_EFFORT:        { group: 'claude', label: N_('Глубина размышлений'), def: 'medium', options: ['low', 'medium', 'high', 'xhigh'] },

  WEBSI_IMAGE_PROVIDER:{ group: 'image', label: N_('Сервис генерации фото'), def: '', options: ['', 'openai', 'yandex'] },
  OPENAI_API_KEY:      { group: 'image', secret: true, label: N_('Ключ OpenAI (или совместимого сервиса)'), when: 'openai' },
  OPENAI_BASE_URL:     { group: 'image', label: N_('Адрес API'), def: 'https://api.openai.com/v1', when: 'openai' },
  WEBSI_IMAGE_MODEL:   { group: 'image', label: N_('Модель'), def: 'gpt-image-2', when: 'openai' },
  WEBSI_IMAGE_QUALITY: { group: 'image', label: N_('Качество'), def: 'medium', options: ['low', 'medium', 'high'], when: 'openai' },
  YANDEX_API_KEY:      { group: 'image', secret: true, label: N_('API-ключ сервисного аккаунта Yandex Cloud'), when: 'yandex' },
  YANDEX_FOLDER_ID:    { group: 'image', label: N_('Идентификатор каталога'), when: 'yandex' },

  S3_ENDPOINT:         { group: 'publish', label: N_('Адрес хранилища'), hint: N_('Например https://<счёт>.r2.cloudflarestorage.com или https://storage.yandexcloud.net') },
  S3_REGION:           { group: 'publish', label: N_('Регион'), def: 'auto', hint: N_('Для Cloudflare R2 — auto, для Yandex Object Storage — ru-central1') },
  S3_BUCKET:           { group: 'publish', label: N_('Бакет') },
  S3_ACCESS_KEY:       { group: 'publish', secret: true, label: N_('Ключ доступа') },
  S3_SECRET_KEY:       { group: 'publish', secret: true, label: N_('Секретный ключ') },
  S3_PUBLIC_URL:       { group: 'publish', label: N_('Публичный адрес бакета'), hint: N_('Адрес, по которому бакет открывается в браузере') },

  STUDIO_NAME:         { group: 'studio', label: N_('Как тебя представлять в сообщениях'), hint: N_('Имя или название студии') },
  STUDIO_URL:          { group: 'studio', label: N_('Ссылка в подвале сайтов'), hint: N_('Пусто — подписи «Сайт сделан …» не будет') },
  STUDIO_CONTACT:      { group: 'studio', label: N_('Твой контакт для ответа'), hint: N_('Телефон или ник в Telegram') },
};

function parse(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line); if (!m) continue;
    let v = m[2]; if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
    out[m[1]] = v;
  }
  return out;
}
let cache = null, cacheAt = 0;
function file() {
  const f = ENV_FILE();
  let mt = 0; try { mt = fs.statSync(f).mtimeMs; } catch { cache = {}; cacheAt = 0; return cache; }
  if (!cache || mt !== cacheAt) { cache = parse(fs.readFileSync(f, 'utf8')); cacheAt = mt; }
  return cache;
}
export function cfg(key) {
  const v = process.env[key] || file()[key];
  return v || KEYS[key]?.def || '';
}
export const source = key => process.env[key] ? 'env' : file()[key] ? 'file' : '';

// Сводка для кабинета: без значений секретов.
export function status() {
  const fields = Object.entries(KEYS).map(([key, k]) => {
    const raw = process.env[key] || file()[key] || '';
    return { key, group: k.group, label: L(k.label), hint: k.hint ? L(k.hint) : '', secret: !!k.secret, options: k.options || null, when: k.when || '', def: k.def || '',
      set: !!raw, source: source(key), value: k.secret ? '' : raw, tail: k.secret && raw ? raw.slice(-4) : '' };
  });
  return { fields, ready: ready() };
}
export function ready() {
  const img = cfg('WEBSI_IMAGE_PROVIDER');
  return {
    // Без ключа клиент Claude может взять вход ant auth login, поэтому «нет ключа» ещё не значит «не работает».
    claude: !!cfg('ANTHROPIC_API_KEY') || !!process.env.ANTHROPIC_AUTH_TOKEN || antProfile(),
    image: img === 'openai' ? !!cfg('OPENAI_API_KEY') : img === 'yandex' ? !!(cfg('YANDEX_API_KEY') && cfg('YANDEX_FOLDER_ID')) : false,
    publish: !!(cfg('S3_ENDPOINT') && cfg('S3_BUCKET') && cfg('S3_ACCESS_KEY') && cfg('S3_SECRET_KEY') && cfg('S3_PUBLIC_URL')),
  };
}

// Вход через `ant auth login` хранится в ~/.config/anthropic; его SDK подхватывает сам, без ключа в настройках.
function antProfile() { try { return fs.readdirSync(path.join(os.homedir(), '.config', 'anthropic')).length > 0; } catch { return false; } }

// Сохраняем только известные ключи; пустая строка убирает ключ из файла. Чужие строки в .env не трогаем.
export function save(patch) {
  const f = ENV_FILE();
  let lines = []; try { lines = fs.readFileSync(f, 'utf8').split(/\r?\n/); } catch {}
  for (const [key, val] of Object.entries(patch)) {
    if (!KEYS[key]) continue;
    const v = String(val ?? '').trim();
    if (/[\r\n]/.test(v)) throw new Error(L('Перенос строки в значении {key}', { key }));
    if (KEYS[key].options && !KEYS[key].options.includes(v)) throw new Error(L('Недопустимое значение {key}', { key }));
    const at = lines.findIndex(l => new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`).test(l));
    const line = /[\s#"']/.test(v) ? `${key}="${v.replace(/"/g, '\\"')}"` : `${key}=${v}`;
    if (!v) { if (at >= 0) lines.splice(at, 1); }
    else if (at >= 0) lines[at] = line; else lines.push(line);
  }
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  fs.writeFileSync(f, lines.join('\n') + '\n', { mode: 0o600 });
  cache = null;
}
