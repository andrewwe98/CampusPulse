import { avatar, database, error, json, requireViewer, safeUsername, viewerFrom } from '@/lib/server';

export async function GET(request: Request) {
  const viewer = await viewerFrom(request); if (!viewer) return error('Sign in required.', 401);
  const stats = await database().prepare(`SELECT
    (SELECT COUNT(*) FROM registrations WHERE user_id=? AND status='registered') AS joined,
    (SELECT COUNT(*) FROM events WHERE organizer_id=?) AS created,
    (SELECT COUNT(*) FROM registrations WHERE user_id=? AND checked_in_at IS NOT NULL) AS checkedIn`).bind(viewer.id, viewer.id, viewer.id).first();
  return json({ user: viewer, stats });
}
export async function PATCH(request: Request) {
  const viewer = requireViewer(await viewerFrom(request)); const body = await request.json().catch(() => ({}));
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : viewer.name;
  const username = body.username === undefined ? viewer.username : safeUsername(body.username);
  const interests = Array.isArray(body.interests) ? body.interests.filter((item): item is string => typeof item === 'string').slice(0, 12) : viewer.interests;
  if (name.length < 2 || username.length < 3) return error('Name and username need at least 2 and 3 characters.');
  const collision = await database().prepare('SELECT id FROM users WHERE username=? AND id<>?').bind(username, viewer.id).first();
  if (collision) return error('That username is already in use.', 409);
  const avatarUrl = typeof body.avatarUrl === 'string' ? body.avatarUrl.trim().slice(0, 1000) : (viewer.avatarUrl || avatar(name));
  await database().prepare('UPDATE users SET name=?, username=?, avatar_url=?, interests=? WHERE id=?').bind(name, username, avatarUrl, JSON.stringify(interests), viewer.id).run();
  return json({ user: { ...viewer, name, username, avatarUrl, interests } });
}
