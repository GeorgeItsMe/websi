// Генерация картинок. Один вход для любого провайдера: generate({prompt, ratio}) -> {bytes, ext}.
// Провайдер пока не выбран; сюда добавляется его вызов, остальной код о нём не знает.
const PROVIDERS = {};
export const provider = () => PROVIDERS[process.env.WEBSI_IMAGE_PROVIDER || ''] || null;
export async function generate(job) {
  const p = provider(); if (!p) throw new Error('Провайдер генерации не подключён');
  return p(job);
}
