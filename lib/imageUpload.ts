'use client';

import { supabase } from './supabase';

export const MEDIA_BUCKET = 'dag-media';
const MAX_BYTES = 2 * 1024 * 1024; // matches the bucket's 2 MB cap (SQL 18)

export type ImageKind = 'photo' | 'screenshot' | 'logo' | 'portrait';

// Longest side in pixels. Screenshots stay large enough to read KDA numbers.
// Photos are saved as JPEG (not WebP) so they also work inside the generated
// player-card images, whose renderer cannot read WebP.
const SETTINGS: Record<ImageKind, { max: number; square: boolean; quality: number; jpeg?: boolean }> = {
  photo: { max: 512, square: true, quality: 0.84, jpeg: true },
  portrait: { max: 1200, square: false, quality: 0.88, jpeg: true },
  logo: { max: 256, square: true, quality: 0.85 },
  screenshot: { max: 1600, square: false, quality: 0.78 },
};

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      // Applies the phone camera's EXIF rotation, so photos are not sideways.
      return await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    } catch { /* fall back to <img> below */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Shrinks an image in the browser before upload: resizes to the kind's size,
 * converts to WebP (JPEG on browsers that cannot encode WebP, e.g. older Safari)
 * and lowers quality until it fits under 2 MB. A 4 MB phone screenshot
 * usually ends up around 150–250 KB.
 */
export async function compressImage(file: File, kind: ImageKind): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  const { max, square, quality, jpeg } = SETTINGS[kind];
  const source = await loadBitmap(file);
  const srcW = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const srcH = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (!srcW || !srcH) throw new Error('This image could not be read.');

  // Square kinds are centre-cropped (profile pictures, logos).
  const side = Math.min(srcW, srcH);
  const sx = square ? (srcW - side) / 2 : 0;
  const sy = square ? (srcH - side) / 2 : 0;
  const sw = square ? side : srcW;
  const sh = square ? side : srcH;
  const scale = Math.min(1, max / Math.max(sw, sh));
  const width = Math.max(1, Math.round(sw * scale));
  const height = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source as CanvasImageSource, sx, sy, sw, sh, 0, 0, width, height);
  if ('close' in source && typeof source.close === 'function') source.close();

  let q = quality;
  for (let attempt = 0; attempt < 5; attempt++) {
    let blob = jpeg ? null : await canvasToBlob(canvas, 'image/webp', q);
    if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (blob && blob.size <= MAX_BYTES) return blob;
    q -= 0.12;
  }
  throw new Error('This image is too large even after compression.');
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Compresses and uploads one image; returns its public URL and final size. */
export async function uploadImage(file: File, kind: ImageKind, folder: string): Promise<{ url: string; bytes: number }> {
  const blob = await compressImage(file, kind);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const now = new Date();
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${now.getTime()}-${Math.random().toString(36).slice(2)}`;
  const path = `${folder}/${now.getFullYear()}-${pad(now.getMonth() + 1)}/${id}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000', // files never change; a new upload gets a new name
    upsert: false,
  });
  if (error) {
    if (/bucket not found/i.test(error.message)) throw new Error('Photo uploads need one-time setup: run supabase/18_MEDIA_UPLOADS.sql.');
    throw new Error(error.message);
  }
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, bytes: blob.size };
}

export const formatBytes = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
