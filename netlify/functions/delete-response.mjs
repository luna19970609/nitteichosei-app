import { eventsStore, json } from './_store.mjs';

export default async (req, ctx) => {
  if (req.method !== 'DELETE') return json({ error: 'Method not allowed' }, 405);

  const { id, responseId } = ctx.params;
  const store = eventsStore();
  const event = await store.get(id, { type: 'json' });
  if (!event || !event.responses) {
    return json({ error: '回答が見つかりません' }, 404);
  }

  const before = event.responses.length;
  event.responses = event.responses.filter(r => r.id !== responseId);
  if (event.responses.length === before) {
    return json({ error: '回答が見つかりません' }, 404);
  }

  await store.setJSON(id, event);
  return json({ ok: true });
};

export const config = { path: '/api/events/:id/responses/:responseId' };
