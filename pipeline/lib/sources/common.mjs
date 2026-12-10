// Общее для сбора через браузер.
import { L } from '../i18n.mjs';
export async function waitCaptcha(page, log) {
  const blocked = async () => /showcaptcha|captcha\.2gis|\/captcha/i.test(await page.url());
  if (!await blocked()) return;
  log(L('карты показали капчу — реши её в открытом окне Chrome, я подожду (до 5 минут)'));
  for (let i = 0; i < 150; i++) { await page.sleep(2000); if (!await blocked()) { await page.sleep(3000); return; } }
  throw new Error(L('капча не решена за 5 минут'));
}
// Рекламные хвосты в ссылках карточек: yclid, utm_* и т. п.
export function cleanUrl(raw) {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|yclid|ysclid|gclid|fbclid|_openstat|from$|erid)/i.test(k)) u.searchParams.delete(k);
    u.hash = '';
    return u.toString();
  } catch { return null; }
}
export const uniq = a => [...new Set(a.filter(Boolean))];
