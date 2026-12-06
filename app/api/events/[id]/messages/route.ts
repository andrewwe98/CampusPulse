import { database, error, id, json, now, requireViewer, viewerFrom } from '@/lib/server';

type Params = { params: Promise<{ id: string }> };
async function exists(eventId: string) { return database().prepare('SELECT id FROM events WHERE id=?').bind(eventId).first(); }
export async function GET(_request: Request, { params }: Params) {
  const { id: eventId } = await params; if (!(await exists(eventId))) return error('Event not found.', 404);
  const rows = await database().prepare(`SELECT m.id,m.body,m.created_at,u.name,u.username,u.avatar_url FROM messages m JOIN users u ON u.id=m.user_id WHERE m.event_id=? ORDER BY m.created_at DESC LIMIT 80`).bind(eventId).all();
  return json({ messages: rows.results.reverse().map((row) => ({ id: row.id, body: row.body, createdAt: row.created_at, user: { name: row.name, username: row.username, avatarUrl: row.avatar_url } })) });
}
export async function POST(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id: eventId } = await params; if (!(await exists(eventId))) return error('Event not found.', 404);
  const body = await request.json().catch(() => ({})); const text = typeof body.body === 'string' ? body.body.trim().slice(0, 800) : '';
  if (!text) return error('Write a message first.');
  const messageId = id(); const createdAt = now(); await database().prepare('INSERT INTO messages (id,event_id,user_id,body,created_at) VALUES (?,?,?,?,?)').bind(messageId,eventId,viewer.id,text,createdAt).run();
  return json({ message: { id: messageId, body: text, createdAt, user: { name: viewer.name, username: viewer.username, avatarUrl: viewer.avatarUrl } } }, 201);
}
