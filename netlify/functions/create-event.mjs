import { eventsStore, newEventId, json } from './_store.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { title, description, candidates } = body || {};
  if (typeof title !== 'string' || !title.trim()) {
    return json({ error: 'タイトルは必須です' }, 400);
  }
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return json({ error: '候補日を1つ以上指定してください' }, 400);
  }
  if (candidates.length > 50) {
    return json({ error: '候補日は50個までです' }, 400);
  }

  const event = {
    id: newEventId(),
    title: title.trim().slice(0, 200),
    description: (description || '').toString().slice(0, 2000),
    candidates: candidates.map((c, i) => ({
      id: `c${i}`,
      label: String(c).slice(0, 100),
    })),
    responses: [],
    createdAt: new Date().toISOString(),
  };

  await eventsStore().setJSON(event.id, event);
  return json({ id: event.id });
};

export const config = { path: '/api/events' };
