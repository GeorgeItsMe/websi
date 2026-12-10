// Генерация картинок. Один вход для любого сервиса: generate({prompt, ratio}) -> {bytes, ext}.
// Новый сервис = одна функция в PROVIDERS; остальной код о нём не знает.
import { cfg } from './config.mjs';
import { UserError } from './claude.mjs';
import { L } from './i18n.mjs';

// Сервисы с фиксированным набором размеров: приводим соотношение сторон к ближайшему.
const SIZE = { '1:1': '1024x1024', '4:3': '1536x1024', '3:2': '1536x1024', '16:9': '1536x1024', '21:9': '1536x1024', '3:4': '1024x1536', '2:3': '1024x1536', '9:16': '1024x1536' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function fail(res, name) {
  let detail = ''; try { const j = await res.json(); detail = j?.error?.message || j?.message || j?.error || ''; } catch {}
  if (res.status === 401 || res.status === 403) return new UserError(L('{name} не принял ключ. Проверь его в настройках.', { name }), 'auth');
  if (res.status === 429) return new UserError(L('{name} ограничил частоту запросов. Подожди и повтори.', { name }), 'rate');
  return new UserError(L('{name}: ошибка {status}', { name, status: res.status }) + (detail ? ' — ' + String(detail).slice(0, 300) : ''), 'api');
}

const PROVIDERS = {
  // Images API OpenAI и совместимые с ним сервисы: POST /images/generations, картинка приходит в data[0].b64_json.
  async openai({ prompt, ratio }, f) {
    const base = cfg('OPENAI_BASE_URL').replace(/\/+$/, '');
    const res = await f(base + '/images/generations', { method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg('OPENAI_API_KEY') },
      body: JSON.stringify({ model: cfg('WEBSI_IMAGE_MODEL'), prompt, size: SIZE[ratio] || '1024x1024', quality: cfg('WEBSI_IMAGE_QUALITY'), n: 1, output_format: 'jpeg' }) });
    if (!res.ok) throw await fail(res, L('Сервис картинок'));
    const item = (await res.json())?.data?.[0];
    if (item?.b64_json) return { bytes: Buffer.from(item.b64_json, 'base64'), ext: 'jpg' };
    if (item?.url) { const img = await f(item.url); if (!img.ok) throw await fail(img, L('Сервис картинок')); return { bytes: Buffer.from(await img.arrayBuffer()), ext: 'jpg' }; }
    throw new UserError(L('Сервис картинок вернул ответ без изображения.'), 'empty');
  },
  // YandexART: запрос ставит операцию, результат забираем опросом. Текст запроса — до 500 символов.
  async yandex({ prompt, ratio }, f, wait = sleep) {
    const host = 'https://llm.api.cloud.yandex.net', headers = { 'content-type': 'application/json', authorization: 'Api-Key ' + cfg('YANDEX_API_KEY') };
    const [w, h] = (ratio || '1:1').split(':');
    const res = await f(host + '/foundationModels/v1/imageGenerationAsync', { method: 'POST', headers,
      body: JSON.stringify({ modelUri: `art://${cfg('YANDEX_FOLDER_ID')}/yandex-art/latest`, messages: [{ text: prompt.slice(0, 500), weight: '1' }],
        generationOptions: { mimeType: 'image/jpeg', aspectRatio: { widthRatio: String(w), heightRatio: String(h) } } }) });
    if (!res.ok) throw await fail(res, 'YandexART');
    const { id } = await res.json();
    if (!id) throw new UserError(L('YandexART не вернул номер операции.'), 'empty');
    for (let i = 0; i < 60; i++) {
      await wait(i < 3 ? 2000 : 4000);
      const op = await f(`${host}/operations/${id}`, { headers });
      if (!op.ok) throw await fail(op, 'YandexART');
      const j = await op.json();
      if (j.error) throw new UserError('YandexART: ' + (j.error.message || L('ошибка генерации')), 'api');
      if (j.done && j.response?.image) return { bytes: Buffer.from(j.response.image, 'base64'), ext: 'jpg' };
    }
    throw new UserError(L('YandexART не успел за отведённое время. Повтори позже.'), 'timeout');
  },
};

export const providerName = () => cfg('WEBSI_IMAGE_PROVIDER');
export const provider = () => PROVIDERS[providerName()] || null;
export const providers = () => Object.keys(PROVIDERS);
export async function generate(job, f = fetch, wait) {
  const p = provider();
  if (!p) throw new UserError(L('Сервис генерации фото не выбран. Открой настройки и подключи его.'), 'no_image');
  try { return await p(job, f, wait); }
  catch (e) { if (e instanceof UserError) throw e; throw new UserError(L('Не удалось получить картинку: {detail}', { detail: e?.message || e }), 'network'); }
}
