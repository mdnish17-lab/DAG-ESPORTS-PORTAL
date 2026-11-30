import 'server-only';
import { createAdminClient } from './supabase-admin';
import { sendPush, type VapidKeys } from './webpush';
import { postDiscord } from './discord';
import { siteUrl } from './site';
import type { Message, Topic } from './notificationMessages';

export function vapidKeys(): VapidKeys | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || 'mailto:admin@dagesports.com' };
}

export type NotifyResult = { pushSent: number; pushFailed: number; removed: number; discord: boolean; configured: { push: boolean; discord: boolean } };

/**
 * Sends one message to everyone following `team` (or all teams) for `topic`,
 * and posts it to Discord. Each channel is skipped quietly if not configured.
 */
export async function notifyTeam(team: string, topic: Topic, msg: Message, opts: { discord?: boolean; imageUrl?: string | null; thumbnailUrl?: string | null } = {}): Promise<NotifyResult> {
  const base = siteUrl();
  const result: NotifyResult = { pushSent: 0, pushFailed: 0, removed: 0, discord: false, configured: { push: false, discord: !!process.env.DISCORD_WEBHOOK_URL } };

  const keys = vapidKeys();
  const db = createAdminClient();
  if (keys && db) {
    result.configured.push = true;
    const { data } = await db.from('push_subscriptions').select('endpoint,p256dh,auth,teams').contains('topics', [topic]);
    const subs = (data || []).filter((s: { teams: string[] }) => s.teams.includes(team) || s.teams.includes('*'));
    const payload = { title: msg.title, body: msg.body, url: msg.url, tag: msg.tag, icon: '/icons/icon-192.png' };
    const expired: string[] = [];
    for (let i = 0; i < subs.length; i += 10) {
      const batch = await Promise.all(subs.slice(i, i + 10).map((s) => sendPush(s, payload, keys)));
      for (const r of batch) {
        if (r.ok) result.pushSent++;
        else result.pushFailed++;
        if (r.expired) expired.push(r.endpoint);
      }
    }
    if (expired.length) {
      await db.from('push_subscriptions').delete().in('endpoint', expired);
      result.removed = expired.length;
    }
  }

  if (opts.discord !== false) {
    result.discord = await postDiscord(msg, { siteUrl: base, team, imageUrl: opts.imageUrl, thumbnailUrl: opts.thumbnailUrl });
  }
  return result;
}
