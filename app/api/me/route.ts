import { json, viewerFrom } from '@/lib/server';
export async function GET(request: Request) { return json({ user: await viewerFrom(request) }); }
