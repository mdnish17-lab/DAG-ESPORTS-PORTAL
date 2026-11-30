import 'server-only';
import type { Message } from './notificationMessages';

/**
 * Posts to a Discord channel through a webhook (Server Settings → Integrations →
 * Webhooks → New Webhook → Copy URL), saved in Vercel as DISCORD_WEBHOOK_URL.
 * Optional per-team channels: DISCORD_WEBHOOK_URL_DAG_LADIES, DISCORD_WEBHOOK_URL_DAG_VALKYRIE, …
 */
export function discordWebhookFor(team?: string): string | null {
  if (team) {
    const perTeam = process.env['DISCORD_WEBHOOK_URL_' + team.toUpperCase().replace(/[^A-Z0-9]+/g, '_')];
    if (perTeam) return perTeam;
  }
  return process.env.DISCORD_WEBHOOK_URL || null;
}

export async function postDiscord(msg: Message, opts: { siteUrl: string; team?: string; imageUrl?: string | null; thumbnailUrl?: string | null }): Promise<boolean> {
  const webhook = discordWebhookFor(opts.team);
  if (!webhook || !/^https:\/\/(discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\//.test(webhook)) return false;
  const link = new URL(msg.url, opts.siteUrl).toString();
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'DAG Esports',
        avatar_url: new URL('/dag-logo.jpg', opts.siteUrl).toString(),
        allowed_mentions: { parse: [] },
        embeds: [{
          title: msg.title.slice(0, 256),
          description: `${msg.body}\n\n[Open on the DAG website](${link})`.slice(0, 4000),
          url: link,
          color: msg.color,
          timestamp: new Date().toISOString(),
          ...(opts.thumbnailUrl ? { thumbnail: { url: opts.thumbnailUrl } } : {}),
          ...(opts.imageUrl ? { image: { url: opts.imageUrl } } : {}),
          footer: { text: opts.team ? `DAG Esports · ${opts.team}` : 'DAG Esports' },
        }],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
