// Поддельный Claude API для тестов: отвечает потоком событий так же, как настоящий /v1/messages.
// script — очередь ответов; каждый ответ: { blocks: [{type:'text',text} | {type:'tool_use',name,input}], stop }.
import http from 'node:http';

export async function mockClaude(script = []) {
  const requests = []; let n = 0;
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); requests.push({ url: req.url, headers: req.headers, body });
    const next = script.shift();
    if (!next) { res.writeHead(500, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'сценарий закончился' } })); }
    if (next.status) { res.writeHead(next.status, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ type: 'error', error: { type: next.errorType || 'invalid_request_error', message: next.message || 'ошибка' } })); }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev('message_start', { message: { id: 'msg_' + (++n), type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
    next.blocks.forEach((b, index) => {
      if (b.type === 'text') { ev('content_block_start', { index, content_block: { type: 'text', text: '' } }); ev('content_block_delta', { index, delta: { type: 'text_delta', text: b.text } }); }
      else { ev('content_block_start', { index, content_block: { type: 'tool_use', id: b.id || `toolu_${n}_${index}`, name: b.name, input: {} } }); ev('content_block_delta', { index, delta: { type: 'input_json_delta', partial_json: b.raw ?? JSON.stringify(b.input) } }); }
      ev('content_block_stop', { index });
    });
    ev('message_delta', { delta: { stop_reason: next.stop || (next.blocks.some(b => b.type === 'tool_use') ? 'tool_use' : 'end_turn'), stop_sequence: null }, usage: { output_tokens: 20 } });
    ev('message_stop', {}); res.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}`, requests, script, close: () => new Promise(r => server.close(r)) };
}

export const lead = (over = {}) => ({
  name: 'Ромашка, цветочная мастерская', address: 'улица Баумана, 5', city: 'Казань', lat: 55.79, lon: 49.11,
  phones: ['+7 (917) 111-22-33', '8 843 200-10-20'], emails: [], urls: ['https://wa.me/79171112233?text=x', 'https://t.me/romashka_kzn'],
  categories: ['Цветы', 'Доставка цветов', 'Оформление праздников'], reviewCount: 48, rating: 4.7, branchCount: 1, photo: '', photoCount: 0, hours: '',
  linksKnown: true, sources: { gis2: '70000001000000001' }, cards: ['https://2gis.ru/firm/70000001000000001'],
  site: { status: 'social_only', reasons: ['only_social_links'], confidence: 'high', checked: [], social: [] }, ...over,
});
