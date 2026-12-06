import { database, ensureDatabase, error, id, json, sessionCookie, verifyPassword } from '@/lib/server';

export async function POST(request: Request) {
  await ensureDatabase();
  const body = await request.json().catch(() => ({}));
  const identity = typeof body.identity === 'string' ? body.identity.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const user = await database().prepare('SELECT id,name,username,email,password_hash,avatar_url,interests FROM users WHERE email=? OR username=?').bind(identity, identity).first<{ id: string; name: string; username: string; email: string; password_hash: string; avatar_url: string | null; interests: string }>();
  if (!user || !(await verifyPassword(password, user.password_hash))) return error('Incorrect email, username, or password.', 401);
  const token = id(); const createdAt = new Date().toISOString();
  await database().prepare('INSERT INTO sessions (id,user_id,expires_at,created_at) VALUES (?,?,?,?)').bind(token, user.id, new Date(Date.now() + 30 * 864e5).toISOString(), createdAt).run();
  return json({ user: { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatar_url, interests: JSON.parse(user.interests || '[]') } }, 200, { 'set-cookie': sessionCookie(token, new URL(request.url).protocol === 'https:') });
}
