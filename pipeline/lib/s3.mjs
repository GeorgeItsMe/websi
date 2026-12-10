// Публикация в S3-совместимое хранилище (Yandex Object Storage, Selectel, Cloudflare R2, AWS и другие).
// Подпись AWS Signature V4 считаем сами, адресуем бакет путём: <адрес>/<бакет>/<ключ>.
import crypto from 'node:crypto';
import { cfg } from './config.mjs';
import { UserError } from './claude.mjs';
import { L } from './i18n.mjs';

const sha = d => crypto.createHash('sha256').update(d).digest('hex');
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
export const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

// Возвращает заголовок Authorization. headers — все подписываемые заголовки, включая host и x-amz-date.
export function sign({ method, path, query = '', headers, payloadHash, region, accessKey, secretKey, service = 's3' }) {
  const amz = headers['x-amz-date']; const day = amz.slice(0, 8);
  const names = Object.keys(headers).map(h => h.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, ' ')]));
  const canonical = [method, path.split('/').map(enc).join('/'), query, names.map(n => `${n}:${lower[n]}\n`).join(''), names.join(';'), payloadHash].join('\n');
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amz, scope, sha(canonical)].join('\n');
  const key = [region, service, 'aws4_request'].reduce((k, part) => hmac(k, part), hmac('AWS4' + secretKey, day));
  return `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope},SignedHeaders=${names.join(';')},Signature=${hmac(key, toSign).toString('hex')}`;
}

export async function putObject({ key, body, type }, f = fetch, now = new Date()) {
  const endpoint = new URL(cfg('S3_ENDPOINT')); const bucket = cfg('S3_BUCKET');
  const path = `${endpoint.pathname.replace(/\/$/, '')}/${bucket}/${key}`;
  const payloadHash = sha(body);
  const headers = { host: endpoint.host, 'content-type': type, 'x-amz-content-sha256': payloadHash, 'x-amz-date': now.toISOString().replace(/[-:]|\.\d{3}/g, '') };
  const authorization = sign({ method: 'PUT', path, headers, payloadHash, region: cfg('S3_REGION'), accessKey: cfg('S3_ACCESS_KEY'), secretKey: cfg('S3_SECRET_KEY') });
  const { host, ...send } = headers;
  let res;
  try { res = await f(endpoint.origin + path.split('/').map(enc).join('/'), { method: 'PUT', headers: { ...send, authorization }, body }); }
  catch (e) { throw new UserError(L('Нет связи с хранилищем: {detail}', { detail: e?.message || e }), 'network'); }
  if (!res.ok) {
    const text = await res.text().catch(() => ''); const code = /<Code>([^<]+)</.exec(text)?.[1] || '';
    if (res.status === 403) throw new UserError(L('Хранилище отклонило ключи или не даёт писать в бакет «{bucket}».', { bucket }) + (code ? ' (' + code + ')' : ''), 'auth');
    if (res.status === 404) throw new UserError(L('Бакет «{bucket}» не найден.', { bucket }), 'bucket');
    throw new UserError(L('Хранилище вернуло ошибку {status}.', { status: res.status + (code ? ' ' + code : '') }), 'api');
  }
}

// Адрес опубликованного сайта. У «сайтового» адреса бакета index.html подставляется сам, у обычного — нет.
export function publicUrl(folder) {
  const base = cfg('S3_PUBLIC_URL').replace(/\/+$/, '');
  return `${base}/${folder}/` + (/website|\.pages\.|\.r2\.dev/.test(base) ? '' : 'index.html');
}
