import { avatar, database, ensureDatabase, error, hashPassword, id, json, safeUsername, sessionCookie, validPassword } from '@/lib/server';

export async function POST(request: Request) {
  await ensureDatabase();
  const body = await request.json().catch(() => ({}));
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const username = safeUsername(body.username);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  if (name.length < 2 || username.length < 3 || !/^\S+@\S+\.\S+$/.test(email)) return error('Enter your name, a 3+ character username, and a valid email.');
  if (!validPassword(body.password)) return error('Use 8+ characters with uppercase, lowercase, and a number.');
  const exists = await database().prepare('SELECT id FROM users WHERE email=? OR username=?').bind(email, username).first();
  if (exists) return error('That email or username is already in use.', 409);
  const userId = id(); const token = id(); const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 30 * 864e5).toISOString();
  await database().batch([
    database().prepare('INSERT INTO users (id,name,username,email,password_hash,avatar_url,interests,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(userId, name, username, email, await hashPassword(body.password), avatar(name), '[]', createdAt),
    database().prepare('INSERT INTO sessions (id,user_id,expires_at,created_at) VALUES (?,?,?,?)').bind(token, userId, expiresAt, createdAt),
  ]);
  return json({ user: { id: userId, name, username, email, avatarUrl: avatar(name), interests: [] } }, 201, { 'set-cookie': sessionCookie(token, new URL(request.url).protocol === 'https:') });
}
