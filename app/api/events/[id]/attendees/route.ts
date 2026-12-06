import { database, error, getEvents, json, requireViewer, viewerFrom } from '@/lib/server';

type Params = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id } = await params; const event = (await getEvents(viewer.id, id))[0];
  if (!event) return error('Event not found.', 404); if (event.organizer.id !== viewer.id) return error('Only the organizer can view attendees.', 403);
  const rows = await database().prepare(`SELECT r.id,r.status,r.checked_in_at,r.created_at,u.name,u.username,u.email,u.avatar_url FROM registrations r JOIN users u ON u.id=r.user_id WHERE r.event_id=? ORDER BY CASE r.status WHEN 'registered' THEN 0 ELSE 1 END, r.created_at ASC`).bind(id).all();
  return json({ attendees: rows.results.map((row) => ({ id: row.id, status: row.status, checkedInAt: row.checked_in_at, createdAt: row.created_at, user: { name: row.name, username: row.username, email: row.email, avatarUrl: row.avatar_url } })) });
}
