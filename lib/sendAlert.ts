'use client';

/**
 * Asks the server to send alerts (phones + Discord) after a coach saves something.
 * Fire-and-forget: saving never waits for or fails because of notifications.
 */
export function sendAlert(body: { type: 'result' | 'scheduled'; matchId: number } | { type: 'report'; reportId: number }) {
  void fetch('/api/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => { /* offline or not configured: ignore */ });
}
