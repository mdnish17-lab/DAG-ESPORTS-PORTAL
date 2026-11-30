import { createAdminClient } from '../../../../lib/supabase-admin';
import { TEAMS } from '../../../../lib/teamTheme';
import { TOPICS } from '../../../../lib/notificationMessages';

// Push services used by Chrome/Android, Firefox, Safari/iOS and Edge.
const ALLOWED_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];

type Body = { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; teams?: unknown; topics?: unknown; endpoint?: string };

function validEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && ALLOWED_HOSTS.some((re) => re.test(url.hostname));
  } catch { return false; }
}
const key = (v: unknown, min: number, max: number) => typeof v === 'string' && /^[A-Za-z0-9_-]+={0,2}$/.test(v) && v.length >= min && v.length <= max;

/** Save or update this device's alert choices. */
export async function POST(request: Request) {
  const db = createAdminClient();
  if (!db) return Response.json({ error: 'Notifications are not set up on the server yet.' }, { status: 503 });
  let body: Body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }

  const sub = body.subscription;
  if (!sub || !validEndpoint(sub.endpoint) || !key(sub.keys?.p256dh, 80, 100) || !key(sub.keys?.auth, 16, 32)) {
    return Response.json({ error: 'Invalid subscription' }, { status: 400 });
  }
  const validTeams = new Set<string>([...TEAMS, '*']);
  const validTopics = new Set<string>(TOPICS.map((t) => t.key));
  const teams = Array.isArray(body.teams) ? [...new Set(body.teams.filter((t): t is string => typeof t === 'string' && validTeams.has(t)))] : [];
  const topics = Array.isArray(body.topics) ? [...new Set(body.topics.filter((t): t is string => typeof t === 'string' && validTopics.has(t)))] : [];

  if (teams.length === 0 || topics.length === 0) {
    await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
    return Response.json({ ok: true, removed: true });
  }
  const { error } = await db.from('push_subscriptions').upsert({
    endpoint: sub.endpoint,
    p256dh: sub.keys!.p256dh,
    auth: sub.keys!.auth,
    teams,
    topics,
    user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
    updated_at: new Date().toISOString(),
  });
  if (error) return Response.json({ error: 'Could not save. Has SQL 19 been run?' }, { status: 500 });
  return Response.json({ ok: true });
}

/** Turn alerts off for this device. */
export async function DELETE(request: Request) {
  const db = createAdminClient();
  if (!db) return Response.json({ ok: true });
  let body: Body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }
  if (!validEndpoint(body.endpoint)) return Response.json({ error: 'Invalid endpoint' }, { status: 400 });
  await db.from('push_subscriptions').delete().eq('endpoint', body.endpoint);
  return Response.json({ ok: true });
}
