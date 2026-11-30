import { createECDH, createPrivateKey, hkdfSync, randomBytes, createCipheriv, sign, type KeyObject } from 'node:crypto';

/**
 * Minimal Web Push sender (RFC 8030 + RFC 8291 "aes128gcm" encryption + RFC 8292 VAPID),
 * using only Node's built-in crypto, so no extra package is needed.
 * Covered by tests/webpush.test.ts, which decrypts what this file produces.
 */

export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string };
export type VapidKeys = { publicKey: string; privateKey: string; subject: string };

export const b64url = {
  encode: (buf: Buffer | Uint8Array) => Buffer.from(buf).toString('base64url'),
  decode: (str: string) => Buffer.from(str, 'base64url'),
};

const RECORD_SIZE = 4096;

/** Encrypts a payload for one subscription. Returns the HTTP body. */
export function encryptPayload(payload: Buffer, sub: { p256dh: string; auth: string }, opts?: { salt?: Buffer; serverKeys?: ReturnType<typeof createECDH> }): Buffer {
  const uaPublic = b64url.decode(sub.p256dh);
  const authSecret = b64url.decode(sub.auth);
  if (uaPublic.length !== 65 || authSecret.length !== 16) throw new Error('Invalid subscription keys');

  const server = opts?.serverKeys ?? createECDH('prime256v1');
  if (!opts?.serverKeys) server.generateKeys();
  const asPublic = server.getPublicKey();
  const ecdhSecret = server.computeSecret(uaPublic);

  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync('sha256', ecdhSecret, authSecret, keyInfo, 32));
  const salt = opts?.salt ?? randomBytes(16);
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));

  if (payload.length + 1 + 16 > RECORD_SIZE) throw new Error('Notification payload too large');
  const cipher = createCipheriv('aes-128-gcm', cek, nonce);
  const ciphertext = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);

  const header = Buffer.alloc(16 + 4 + 1);
  salt.copy(header, 0);
  header.writeUInt32BE(RECORD_SIZE, 16);
  header.writeUInt8(asPublic.length, 20);
  return Buffer.concat([header, asPublic, ciphertext]);
}

function vapidPrivateKey(keys: VapidKeys): KeyObject {
  const pub = b64url.decode(keys.publicKey);
  if (pub.length !== 65) throw new Error('VAPID public key must be 65 bytes (uncompressed P-256)');
  return createPrivateKey({
    key: { kty: 'EC', crv: 'P-256', d: keys.privateKey, x: b64url.encode(pub.subarray(1, 33)), y: b64url.encode(pub.subarray(33, 65)) },
    format: 'jwk',
  });
}

/** VAPID Authorization header value for a push service endpoint. */
export function vapidAuthorization(endpoint: string, keys: VapidKeys, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const header = b64url.encode(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64url.encode(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSeconds + 12 * 60 * 60, sub: keys.subject })));
  const unsigned = `${header}.${claims}`;
  const signature = sign('sha256', Buffer.from(unsigned), { key: vapidPrivateKey(keys), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${unsigned}.${b64url.encode(signature)}, k=${keys.publicKey}`;
}

export type PushResult = { endpoint: string; ok: boolean; status: number; expired: boolean };

/** Sends one notification. `expired` = the browser unsubscribed; delete the subscription. */
export async function sendPush(sub: PushSubscriptionKeys, message: object, keys: VapidKeys, ttlSeconds = 24 * 60 * 60): Promise<PushResult> {
  try {
    const body = encryptPayload(Buffer.from(JSON.stringify(message)), sub);
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: vapidAuthorization(sub.endpoint, keys),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(ttlSeconds),
        Urgency: 'high',
      },
      body: new Uint8Array(body),
    });
    return { endpoint: sub.endpoint, ok: res.ok, status: res.status, expired: res.status === 404 || res.status === 410 };
  } catch {
    return { endpoint: sub.endpoint, ok: false, status: 0, expired: false };
  }
}

/** Creates a new VAPID key pair (run once: `npm run vapid-keys`). */
export function generateVapidKeys() {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  // getPrivateKey() drops leading zero bytes; VAPID needs exactly 32.
  const d = ecdh.getPrivateKey();
  const padded = Buffer.concat([Buffer.alloc(32 - d.length), d]);
  return { publicKey: b64url.encode(ecdh.getPublicKey()), privateKey: b64url.encode(padded) };
}


