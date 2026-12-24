import { DISCORD_FALLBACK_INVITE } from '../../lib/community';

// The redirect is built once a day. With the bot set up, each rebuild asks
// Discord for a 7-day invite, so the link on the website never expires.
export const dynamic = 'force-static';
export const revalidate = 86400;

/**
 * /discord → a working invite to the DAG Discord server.
 * Needs two Vercel environment variables to renew invites by itself:
 *   DISCORD_BOT_TOKEN          bot token (bot must have "Create Invite" in that channel)
 *   DISCORD_INVITE_CHANNEL_ID  channel the invite opens on
 * Without them, or if Discord does not answer, the current invite is used.
 */
async function freshInvite(): Promise<string | null> {
  const token = process.env.DISCORD_BOT_TOKEN;
  const channel = process.env.DISCORD_INVITE_CHANNEL_ID;
  if (!token || !channel || !/^\d{5,25}$/.test(channel)) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10/channels/${channel}/invites`, {
      method: 'POST',
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
      // unique:false lets Discord reuse a matching invite instead of making a new one each time.
      body: JSON.stringify({ max_age: 7 * 24 * 60 * 60, max_uses: 0, unique: false }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { code?: string };
    return data.code && /^[A-Za-z0-9-]+$/.test(data.code) ? `https://discord.gg/${data.code}` : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const url = (await freshInvite()) || DISCORD_FALLBACK_INVITE;
  return new Response(null, { status: 307, headers: { Location: url } });
}
