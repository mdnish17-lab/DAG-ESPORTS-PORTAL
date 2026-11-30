'use client';

import { useEffect } from 'react';
import { initPwa } from './pwa';

/** Registers the service worker and listens for the install prompt. Renders nothing. */
export default function PwaSetup() {
  useEffect(() => { initPwa(); }, []);
  return null;
}
