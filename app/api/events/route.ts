import { database, ensureDatabase, error, eventPayload, getEvents, id, json, now, requireViewer, viewerFrom } from '@/lib/server';

export async function GET(request: Request) { return json({ events: await getEvents((await viewerFrom(request))?.id) }); }
export async function POST(request: Request) {
  const viewer = requireViewer(await viewerFrom(request));
  try {
    const item = eventPayload(await request.json()); const eventId = id(); const checkinCode = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
    await ensureDatabase();
    await database().prepare('INSERT INTO events (id,organizer_id,title,description,event_date,start_time,end_time,category,venue,location_label,latitude,longitude,capacity,cover_image,checkin_code,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(eventId, viewer.id, item.title, item.description, item.eventDate, item.startTime, item.endTime, item.category, item.venue, item.locationLabel, item.latitude, item.longitude, item.capacity, item.coverImage, checkinCode, now()).run();
    return json({ event: (await getEvents(viewer.id, eventId))[0] }, 201);
  } catch (cause) { return error(cause instanceof Error ? cause.message : 'Could not create event.'); }
}
