import { database, error, getEvents, json, requireViewer, viewerFrom } from '@/lib/server';

type Params = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id } = await params;
  const event = (await getEvents(viewer.id, id))[0]; if (!event) return error('Event not found.', 404);
  const body = await request.json().catch(() => ({}));
  if (!event.registrationStatus || event.registrationStatus === 'waitlisted') return error('A confirmed registration is required before checking in.', 403);
  if (event.checkedInAt) return error('You are already checked in.', 409);
  if (String(body.code || '').trim().toUpperCase() !== event.checkinCode) return error('That check-in code is not valid for this event.', 403);
  await database().prepare('UPDATE registrations SET checked_in_at=? WHERE event_id=? AND user_id=? AND checked_in_at IS NULL').bind(new Date().toISOString(), id, viewer.id).run();
  return json({ event: (await getEvents(viewer.id, id))[0] });
}
