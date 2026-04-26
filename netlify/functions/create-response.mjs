import { eventsStore, newResponseId, json } from './_store.mjs';

export default async (req, ctx) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const store = eventsStore();
  const event = await store.get(ctx.params.id, { type: 'json' });
  if (!event) return json({ error: 'イベントが見つかりません' }, 404);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { id: respId, name, comment, answers } = body || {};
  if (typeof name !== 'string' || !name.trim()) {
    return json({ error: '名前は必須です' }, 400);
  }
  if (typeof answers !== 'object' || answers === null) {
    return json({ error: '回答が不正です' }, 400);
  }

  const validStatus = new Set(['ok', 'maybe', 'ng']);
  const cleanAnswers = {};
  for (const c of event.candidates) {
    const v = answers[c.id];
    cleanAnswers[c.id] = validStatus.has(v) ? v : 'ng';
  }

  const response = {
    id: respId || newResponseId(),
    name: name.trim().slice(0, 50),
    comment: (comment || '').toString().slice(0, 500),
    answers: cleanAnswers,
    updatedAt: new Date().toISOString(),
  };

  event.responses ??= [];
  const idx = event.responses.findIndex(r => r.id === response.id);
  if (idx >= 0) event.responses[idx] = response;
  else event.responses.push(response);

  await store.setJSON(ctx.params.id, event);
  return json(response);
};

export const config = { path: '/api/events/:id/responses' };
