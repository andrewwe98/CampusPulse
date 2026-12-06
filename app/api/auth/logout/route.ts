import { database, expiredSessionCookie, json } from '@/lib/server';

export async function POST(request: Request) {
  const token = request.headers.get('cookie')?.split(';').map((value) => value.trim()).find((value) => value.startsWith('cp_session='))?.slice(11);
  if (token) await database().prepare('DELETE FROM sessions WHERE id=?').bind(token).run().catch(() => undefined);
  return json({ ok: true }, 200, { 'set-cookie': expiredSessionCookie });
}
