// Вызовы Claude через официальный SDK. Ключ берётся из настроек, из окружения или из входа `ant auth login`.
// Запросы всегда потоковые (длинные ответы не упираются в таймаут) и всегда с адаптивным размышлением.
import { cfg } from './config.mjs';
import { L } from './i18n.mjs';

// Ошибка, текст которой можно показать человеку как есть.
export class UserError extends Error { constructor(message, code = 'error') { super(message); this.code = code; } }

let Anthropic = null;
export async function sdk() {
  if (!Anthropic) {
    try { Anthropic = (await import('@anthropic-ai/sdk')).default; }
    catch { throw new UserError(L('Не установлен пакет @anthropic-ai/sdk. Выполни npm install в папке проекта.'), 'no_sdk'); }
  }
  return Anthropic;
}
export async function client() {
  const A = await sdk();
  const apiKey = cfg('ANTHROPIC_API_KEY'), baseURL = cfg('ANTHROPIC_BASE_URL');
  try { return new A({ ...(apiKey ? { apiKey } : {}), ...(baseURL ? { baseURL } : {}) }); }
  catch (e) { throw new UserError(L('Claude не подключён: добавь ключ в настройках или выполни ant auth login.') + ' ' + (e?.message || ''), 'no_key'); }
}

// Запасная модель на случай отказа классификатора безопасности есть только у этих моделей.
const HAS_FALLBACK = /^claude-(fable|mythos|opus)-5|^claude-sonnet-5-5/;

// Параметры запроса. direct = ходим прямо в api.anthropic.com: тогда включаем то, что шлюзы могут не понять.
export function buildParams({ system, messages, tools, schema, maxTokens = 64000, effort, model, direct }) {
  const params = {
    model: model || cfg('WEBSI_MODEL'), max_tokens: maxTokens,
    thinking: { type: 'adaptive' },
    output_config: { effort: effort || cfg('WEBSI_EFFORT'), ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
    ...(system ? { system } : {}), messages,
  };
  // Крупные аргументы инструментов идут по мере генерации; за это проверяем их сами (см. sites/agent.mjs).
  if (tools?.length) params.tools = direct ? tools.map(t => ({ ...t, eager_input_streaming: true })) : tools;
  if (direct) {
    params.cache_control = { type: 'ephemeral' };
    if (HAS_FALLBACK.test(params.model)) { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
  }
  return params;
}

export async function ask(opts) {
  const A = await sdk(); const c = await client();
  const direct = !cfg('ANTHROPIC_BASE_URL');
  const params = buildParams({ ...opts, direct });
  let message;
  try {
    const stream = params.betas ? c.beta.messages.stream(params, { signal: opts.signal }) : c.messages.stream(params, { signal: opts.signal });
    if (opts.onText) stream.on('text', opts.onText);
    message = await stream.finalMessage();
  } catch (e) { throw explain(e, A); }
  if (message.stop_reason === 'refusal') throw new UserError(L('Claude отказался выполнять этот запрос. Переформулируй задачу.'), 'refusal');
  return message;
}

export const textOf = message => message.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();

// Один запрос, ответ строго по JSON-схеме.
export async function askJson({ system, user, schema, effort, maxTokens = 16000 }) {
  const message = await ask({ system, schema, effort, maxTokens, messages: [{ role: 'user', content: user }] });
  if (message.stop_reason === 'max_tokens') throw new UserError(L('Ответ Claude оборвался по длине. Повтори запрос.'), 'truncated');
  try { return JSON.parse(textOf(message)); }
  catch { throw new UserError(L('Claude вернул ответ не в том формате. Повтори запрос.'), 'bad_json'); }
}

// Ошибки SDK -> понятный текст. Порядок от частного к общему: сетевая ошибка — подкласс APIError.
export function explain(e, A = Anthropic) {
  if (e instanceof UserError) return e;
  if (A) {
    if (e instanceof A.AuthenticationError) return new UserError(L('Claude не принял ключ. Проверь его в настройках.'), 'auth');
    if (e instanceof A.PermissionDeniedError) return new UserError(L('У этого ключа нет доступа к выбранной модели Claude.'), 'permission');
    if (e instanceof A.NotFoundError) return new UserError(L('Модель «{model}» не найдена. Проверь её название в настройках.', { model: cfg('WEBSI_MODEL') }), 'model');
    if (e instanceof A.RateLimitError) return new UserError(L('Claude ограничил частоту запросов. Подожди минуту и повтори.'), 'rate');
    if (e instanceof A.BadRequestError) return new UserError(L('Claude отклонил запрос: {detail}', { detail: e.message }), 'bad_request');
    if (e instanceof A.APIConnectionError) return new UserError(L('Нет связи с Claude API. Проверь интернет и адрес API в настройках.'), 'network');
    if (e instanceof A.APIError) return new UserError(L('Ошибка Claude API {status}: {detail}', { status: e.status || '', detail: e.message }), 'api');
  }
  if (e?.name === 'AbortError') return new UserError(L('Запрос отменён.'), 'aborted');
  return new UserError(L('Не удалось вызвать Claude: {detail}. Если ключа нет — добавь его в настройках или выполни ant auth login.', { detail: e?.message || e }), 'unknown');
}
