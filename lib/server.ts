import { env } from 'cloudflare:workers';

export type Viewer = { id: string; name: string; username: string; email: string; avatarUrl: string | null; interests: string[]; createdAt: string };
export type CampusEvent = {
  id: string; title: string; description: string; eventDate: string; startTime: string; endTime: string;
  category: string; venue: string; locationLabel: string; latitude: number; longitude: number;
  capacity: number; coverImage: string | null; checkinCode?: string; createdAt: string;
  organizer: { id: string; name: string; username: string; avatarUrl: string | null };
  attendeeCount: number; remaining: number; registrationStatus: 'registered' | 'waitlisted' | null; checkedInAt: string | null;
};

const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const db = () => {
  if (!env.DB) throw new Error('The CampusPulse D1 database binding is not configured.');
  return env.DB;
};

let initialized: Promise<void> | undefined;
export function ensureDatabase() {
  if (!initialized) initialized = (async () => {
    const database = db();
    await database.batch([
      database.prepare('PRAGMA foreign_keys = ON'),
      database.prepare('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, avatar_url TEXT, interests TEXT NOT NULL DEFAULT \'[]\', created_at TEXT NOT NULL)'),
      database.prepare('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL)'),
      database.prepare('CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, organizer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT NOT NULL, event_date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, category TEXT NOT NULL, venue TEXT NOT NULL, location_label TEXT NOT NULL, latitude REAL NOT NULL, longitude REAL NOT NULL, capacity INTEGER NOT NULL, cover_image TEXT, checkin_code TEXT NOT NULL, created_at TEXT NOT NULL)'),
      database.prepare('CREATE TABLE IF NOT EXISTS registrations (id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL CHECK(status IN (\'registered\',\'waitlisted\')), checked_in_at TEXT, created_at TEXT NOT NULL, UNIQUE(event_id,user_id))'),
      database.prepare('CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at TEXT NOT NULL)'),
      database.prepare('CREATE INDEX IF NOT EXISTS events_date_idx ON events(event_date)'),
      database.prepare('CREATE INDEX IF NOT EXISTS events_organizer_idx ON events(organizer_id)'),
      database.prepare('CREATE INDEX IF NOT EXISTS registrations_event_status_idx ON registrations(event_id,status)'),
      database.prepare('CREATE INDEX IF NOT EXISTS messages_event_created_idx ON messages(event_id,created_at)'),
    ]);
    await seedCampusEvents(database);
  })();
  return initialized;
}

async function seedCampusEvents(database: D1Database) {
  const organizerId = 'northbridge-student-life';
  const createdAt = now();
  await database.prepare('INSERT OR IGNORE INTO users (id,name,username,email,password_hash,avatar_url,interests,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(organizerId, 'Student Life', 'studentlife', 'studentlife@northbridge.edu', 'service-account', null, '[]', createdAt).run();
  const count = await database.prepare('SELECT COUNT(*) AS count FROM events').first<{ count: number }>();
  if ((count?.count ?? 0) > 0) return;
  const events = [
    ['golden-hour-social', 'Golden Hour Social', 'Lawn games, iced coffee, and a very good excuse to meet someone new.', '2026-12-10', '17:30', '20:00', 'Social', 'The Quad', 'Main Quad', 41.8784, -87.6295, 120, '7K9Q'],
    ['build-night-ai-design', 'Build Night: AI × Design', 'A low-pressure studio night for makers, designers, and curious beginners.', '2026-12-10', '18:00', '21:00', 'Tech', 'Innovation Lab', 'Science Hall, Room 204', 41.8793, -87.6277, 60, 'N4XM'],
    ['sunset-yoga', 'Sunset Yoga', 'Start slow. Bring a mat or borrow one from us.', '2026-12-11', '07:00', '08:00', 'Wellness', 'East Lawn', 'East Lawn', 41.8801, -87.6313, 40, 'Y2LA'],
    ['open-mic', 'Open Mic: After Dark', 'Poetry, acoustic sets, comedy — the mic is yours.', '2026-12-11', '20:00', '22:00', 'Arts', 'The Lantern', 'Student Center lower level', 41.8775, -87.6283, 100, 'M8RP'],
    ['volleyball', 'Pick-up Volleyball', 'Drop in, play a few games, leave with new teammates.', '2026-12-12', '16:30', '18:30', 'Sports', 'North Courts', 'North Athletic Courts', 41.8805, -87.6265, 32, 'V6HE'],
    ['career-coffee', 'Career Coffee Chats', 'Ten-minute conversations with alumni working in product and tech.', '2026-12-12', '10:00', '12:00', 'Career', 'Career Center', 'Career Center, West Wing', 41.8771, -87.6311, 25, 'C3WD'],
  ];
  await database.batch(events.map((event) => database.prepare('INSERT INTO events (id,organizer_id,title,description,event_date,start_time,end_time,category,venue,location_label,latitude,longitude,capacity,cover_image,checkin_code,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(event[0], organizerId, ...event.slice(1, 12), null, event[12], createdAt)));
}

export async function hashPassword(password: string, salt = crypto.randomUUID()) {
  const bytes = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveBits']);
  // Cloudflare Workers enforces a 100k PBKDF2 ceiling; use that supported limit consistently for sign-up and login.
  const derived = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: bytes.encode(salt), iterations: 100000, hash: 'SHA-256' }, material, 256);
  const output = Array.from(new Uint8Array(derived), (n) => n.toString(16).padStart(2, '0')).join('');
  return `${salt}:${output}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt] = stored.split(':');
  if (!salt) return false;
  return (await hashPassword(password, salt)) === stored;
}
export function validPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);
}
export function safeUsername(value: unknown) { return typeof value === 'string' ? value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) : ''; }
export function avatar(name: string) { return name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CP'; }
export function sessionCookie(token: string, secure: boolean) { return `cp_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure ? '; Secure' : ''}`; }
export const expiredSessionCookie = 'cp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0';
function cookie(request: Request, name: string) { return request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1); }
export async function viewerFrom(request: Request): Promise<Viewer | null> {
  await ensureDatabase();
  const token = cookie(request, 'cp_session');
  if (!token) return null;
  const session = await db().prepare('SELECT s.user_id, s.expires_at FROM sessions s WHERE s.id = ?').bind(token).first<{ user_id: string; expires_at: string }>();
  if (!session || new Date(session.expires_at).getTime() < Date.now()) return null;
  const user = await db().prepare('SELECT id,name,username,email,avatar_url,interests,created_at FROM users WHERE id = ?').bind(session.user_id).first<Omit<Viewer, 'avatarUrl' | 'createdAt'> & { avatar_url: string | null; created_at: string }>();
  if (!user) return null;
  return { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatar_url, interests: parseInterests(user.interests), createdAt: user.created_at };
}
export function requireViewer(viewer: Viewer | null) { if (!viewer) throw new Response(JSON.stringify({ error: 'Sign in required.' }), { status: 401, headers: { 'content-type': 'application/json' } }); return viewer; }
export function json(data: unknown, status = 200, headers?: HeadersInit) { return Response.json(data, { status, headers }); }
export function error(message: string, status = 400) { return json({ error: message }, status); }
export function database() { return db(); }
export function parseInterests(value: string | null) { try { return JSON.parse(value || '[]') as string[]; } catch { return []; } }
export function eventRow(row: Record<string, unknown>): CampusEvent {
  return { id: String(row.id), title: String(row.title), description: String(row.description), eventDate: String(row.event_date), startTime: String(row.start_time), endTime: String(row.end_time), category: String(row.category), venue: String(row.venue), locationLabel: String(row.location_label), latitude: Number(row.latitude), longitude: Number(row.longitude), capacity: Number(row.capacity), coverImage: row.cover_image ? String(row.cover_image) : null, createdAt: String(row.created_at), checkinCode: row.checkin_code ? String(row.checkin_code) : undefined, organizer: { id: String(row.organizer_id), name: String(row.organizer_name), username: String(row.organizer_username), avatarUrl: row.organizer_avatar ? String(row.organizer_avatar) : null }, attendeeCount: Number(row.attendee_count || 0), remaining: Number(row.capacity) - Number(row.attendee_count || 0), registrationStatus: row.registration_status === 'registered' || row.registration_status === 'waitlisted' ? row.registration_status : null, checkedInAt: row.checked_in_at ? String(row.checked_in_at) : null };
}
export async function getEvents(viewerId?: string, eventId?: string) {
  await ensureDatabase();
  const query = `SELECT e.*, u.name AS organizer_name, u.username AS organizer_username, u.avatar_url AS organizer_avatar,
    (SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id AND r.status='registered') AS attendee_count,
    (SELECT r.status FROM registrations r WHERE r.event_id=e.id AND r.user_id=?) AS registration_status,
    (SELECT r.checked_in_at FROM registrations r WHERE r.event_id=e.id AND r.user_id=?) AS checked_in_at
    FROM events e JOIN users u ON u.id=e.organizer_id ${eventId ? 'WHERE e.id=?' : ''} ORDER BY e.event_date ASC, e.start_time ASC`;
  const statement = database().prepare(query).bind(viewerId || '', viewerId || '', ...(eventId ? [eventId] : []));
  const rows = await statement.all<Record<string, unknown>>();
  return rows.results.map(eventRow);
}
export function eventPayload(input: Record<string, unknown>) {
  const strings = ['title','description','eventDate','startTime','endTime','category','venue','locationLabel'] as const;
  const output: Record<string, string | number | null> = {};
  for (const field of strings) output[field] = typeof input[field] === 'string' ? input[field].trim() : '';
  const latitude = Number(input.latitude); const longitude = Number(input.longitude); const capacity = Number(input.capacity);
  if (Object.values(output).some((value) => !value) || !Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isInteger(capacity) || capacity < 1) throw new Error('Complete every event field and use a capacity of at least 1.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(output.eventDate)) || !/^\d{2}:\d{2}$/.test(String(output.startTime)) || !/^\d{2}:\d{2}$/.test(String(output.endTime))) throw new Error('Use valid event date and times.');
  output.latitude = latitude; output.longitude = longitude; output.capacity = capacity;
  output.coverImage = typeof input.coverImage === 'string' && input.coverImage.trim() ? input.coverImage.trim().slice(0, 1000) : null;
  return output;
}
export { id, now };
