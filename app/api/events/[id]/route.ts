import { database, error, eventPayload, getEvents, json, requireViewer, viewerFrom } from '@/lib/server';

type Params = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Params) { const { id } = await params; const event = (await getEvents((await viewerFrom(request))?.id, id))[0]; return event ? json({ event }) : error('Event not found.', 404); }
export async function PATCH(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id } = await params;
  const event = (await getEvents(viewer.id, id))[0]; if (!event) return error('Event not found.', 404); if (event.organizer.id !== viewer.id) return error('Only the organizer can edit this event.', 403);
  try { const item = eventPayload(await request.json()); await database().prepare('UPDATE events SET title=?,description=?,event_date=?,start_time=?,end_time=?,category=?,venue=?,location_label=?,latitude=?,longitude=?,capacity=?,cover_image=? WHERE id=?').bind(item.title,item.description,item.eventDate,item.startTime,item.endTime,item.category,item.venue,item.locationLabel,item.latitude,item.longitude,item.capacity,item.coverImage,id).run(); return json({ event: (await getEvents(viewer.id, id))[0] }); } catch (cause) { return error(cause instanceof Error ? cause.message : 'Could not update event.'); }
}
export async function DELETE(request: Request, { params }: Params) {
  const viewer = requireViewer(await viewerFrom(request)); const { id } = await params; const event = (await getEvents(viewer.id, id))[0]; if (!event) return error('Event not found.', 404); if (event.organizer.id !== viewer.id) return error('Only the organizer can delete this event.', 403);
  await database().prepare('DELETE FROM events WHERE id=?').bind(id).run(); return json({ ok: true });
}
