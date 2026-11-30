'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';

type Props = {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Shown when there is no URL or the image fails to load. */
  fallback?: ReactNode;
  priority?: boolean;
  sizes?: string;
};

/**
 * Player photos, achievement photos and screenshots are pasted URLs from many
 * different hosts, so they are not routed through the Next.js optimizer
 * (that would turn the site into an open image proxy). They still get lazy
 * loading, async decoding, fixed dimensions (no layout jump) and a fallback
 * instead of a broken-image icon when a link stops working.
 */
export default function RemoteImage({ src, alt, width, height, className, fallback = null, priority = false, sizes }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = typeof src === 'string' ? src.trim() : '';
  if (!url || failedSrc === url) return <>{fallback}</>;
  return (
    <Image src={url} alt={alt} width={width} height={height} className={className} unoptimized
      priority={priority} loading={priority ? undefined : 'lazy'} sizes={sizes}
      onError={() => setFailedSrc(url)} />
  );
}
