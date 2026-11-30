// Prints a new key pair for push notifications. Run once: npm run vapid-keys
// Put both values in Vercel → Settings → Environment Variables (see NOTIFICATIONS_SETUP.md).
import { generateVapidKeys } from '../lib/webpush.ts';

const keys = generateVapidKeys();
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
