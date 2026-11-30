import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createDecipheriv, hkdfSync, randomBytes, verify, createPublicKey } from 'node:crypto';
import { encryptPayload, vapidAuthorization, generateVapidKeys, b64url } from '../lib/webpush.ts';

// Decrypts exactly as a browser does (RFC 8291), to prove the sender is correct.
function browserDecrypt(body: Buffer, ua: ReturnType<typeof createECDH>, authSecret: Buffer): string {
  const salt = body.subarray(0, 16);
  const rs = body.readUInt32BE(16);
  const idlen = body.readUInt8(20);
  const asPublic = body.subarray(21, 21 + idlen);
  const ciphertext = body.subarray(21 + idlen);
  assert.equal(rs, 4096);
  const ecdhSecret = ua.computeSecret(asPublic);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]);
  const ikm = Buffer.from(hkdfSync('sha256', ecdhSecret, authSecret, keyInfo, 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const decipher = createDecipheriv('aes-128-gcm', cek, nonce);
  decipher.setAuthTag(ciphertext.subarray(ciphertext.length - 16));
  const padded = Buffer.concat([decipher.update(ciphertext.subarray(0, ciphertext.length - 16)), decipher.final()]);
  assert.equal(padded[padded.length - 1], 2, 'last-record delimiter');
  return padded.subarray(0, padded.length - 1).toString();
}

test('encrypted push payload decrypts to the original message', () => {
  const ua = createECDH('prime256v1');
  ua.generateKeys();
  const auth = randomBytes(16);
  const message = JSON.stringify({ title: 'DAG Valkyrie vs Team X', body: 'Starts in 1 hour ⏰', url: '/team-performance?team=DAG%20Valkyrie' });
  const body = encryptPayload(Buffer.from(message), { p256dh: b64url.encode(ua.getPublicKey()), auth: b64url.encode(auth) });
  assert.equal(browserDecrypt(body, ua, auth), message);
});

test('each message uses a fresh salt and server key', () => {
  const ua = createECDH('prime256v1');
  ua.generateKeys();
  const sub = { p256dh: b64url.encode(ua.getPublicKey()), auth: b64url.encode(randomBytes(16)) };
  const a = encryptPayload(Buffer.from('x'), sub);
  const b = encryptPayload(Buffer.from('x'), sub);
  assert.notDeepEqual(a.subarray(0, 16), b.subarray(0, 16));
  assert.notDeepEqual(a.subarray(21, 86), b.subarray(21, 86));
});

test('rejects malformed subscription keys', () => {
  assert.throws(() => encryptPayload(Buffer.from('x'), { p256dh: 'abc', auth: 'def' }));
});

test('VAPID header carries a valid ES256 signature for the push service origin', () => {
  const keys = { ...generateVapidKeys(), subject: 'mailto:admin@dag.example' };
  const header = vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc123', keys, 1_800_000_000);
  const match = /^vapid t=([^,]+), k=(.+)$/.exec(header);
  assert.ok(match);
  assert.equal(match![2], keys.publicKey);
  const [h, c, s] = match![1].split('.');
  const claims = JSON.parse(Buffer.from(c, 'base64url').toString());
  assert.equal(claims.aud, 'https://fcm.googleapis.com');
  assert.equal(claims.sub, 'mailto:admin@dag.example');
  assert.equal(claims.exp, 1_800_000_000 + 43200);
  const pub = b64url.decode(keys.publicKey);
  const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64url.encode(pub.subarray(1, 33)), y: b64url.encode(pub.subarray(33)) }, format: 'jwk' });
  assert.ok(verify('sha256', Buffer.from(`${h}.${c}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});

test('generated VAPID keys have browser-compatible sizes', () => {
  const keys = generateVapidKeys();
  assert.equal(b64url.decode(keys.publicKey).length, 65);
  assert.equal(b64url.decode(keys.privateKey).length, 32);
});
