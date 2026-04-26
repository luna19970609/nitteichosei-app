import { eventsStore, json } from './_store.mjs';

export default async (req, ctx) => {
  if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const event = await eventsStore().get(ctx.params.id, { type: 'json' });
  if (!event) return json({ error: 'イベントが見つかりません' }, 404);
  return json(event);
};

export const config = { path: '/api/events/:id' };
