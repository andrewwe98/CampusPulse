import { database, error, getEvents, id, json, now, requireViewer, viewerFrom } from '@/lib/server';

type Params = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id: eventId } = await params;
  const event = (await getEvents(viewer.id, eventId))[0]; if (!event) return error('Event not found.', 404);
  if (event.registrationStatus) return error('You already have a registration for this event.', 409);
  // The status is decided inside SQLite from its current registration count, so the capacity is enforced by stored data rather than the browser.
  await database().prepare(`INSERT INTO registrations (id,event_id,user_id,status,checked_in_at,created_at)
    SELECT ?, ?, ?, CASE WHEN (SELECT COUNT(*) FROM registrations WHERE event_id=? AND status='registered') < (SELECT capacity FROM events WHERE id=?) THEN 'registered' ELSE 'waitlisted' END, NULL, ?
    WHERE EXISTS (SELECT 1 FROM events WHERE id=?)`).bind(id(), eventId, viewer.id, eventId, eventId, now(), eventId).run();
  return json({ event: (await getEvents(viewer.id, eventId))[0] }, 201);
}
export async function DELETE(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id: eventId } = await params;
  const removed = await database().prepare('DELETE FROM registrations WHERE event_id=? AND user_id=?').bind(eventId, viewer.id).run();
  if (!removed.meta.changes) return error('You are not registered for this event.', 404);
  const next = await database().prepare(`SELECT id FROM registrations WHERE event_id=? AND status='waitlisted' ORDER BY created_at ASC LIMIT 1`).bind(eventId).first<{ id: string }>();
  if (next) await database().prepare("UPDATE registrations SET status='registered' WHERE id=? AND status='waitlisted'").bind(next.id).run();
  return json({ event: (await getEvents(viewer.id, eventId))[0] });
}
