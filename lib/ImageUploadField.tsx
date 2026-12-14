'use client';

import { useId, useRef, useState } from 'react';
import RemoteImage from './RemoteImage';
import { notify } from './feedback';
import { uploadImage, formatBytes, type ImageKind } from './imageUpload';

const inputClass = 'min-h-11 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-accent';

type SingleProps = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
  kind: ImageKind;
  folder: string;
};

/** One image: upload from the phone/computer (auto-compressed) or paste a link. */
export function ImageUploadField({ label, value, onChange, onBusyChange, kind, folder }: SingleProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showLink, setShowLink] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    onBusyChange?.(true);
    try {
      const { url, bytes } = await uploadImage(file, kind, folder);
      onChange(url);
      notify(`Uploaded (${formatBytes(file.size)} → ${formatBytes(bytes)}).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</span>
      <div className="flex items-center gap-3">
        <RemoteImage src={value} alt="" width={56} height={56}
          className={`h-14 w-14 shrink-0 border border-gray-700 ${kind === 'portrait' || kind === 'screenshot' ? 'rounded-lg object-contain' : 'rounded-full object-cover'}`}
          fallback={<div className={`flex h-14 w-14 shrink-0 items-center justify-center border border-dashed border-gray-700 text-xl text-gray-600 ${kind === 'portrait' || kind === 'screenshot' ? 'rounded-lg' : 'rounded-full'}`}>＋</div>} />
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <input ref={fileRef} id={inputId} type="file" accept="image/*" className="sr-only"
            onChange={(e) => { void handleFile(e.target.files?.[0]); }} />
          <label htmlFor={inputId} aria-disabled={busy}
            className={`flex min-h-11 cursor-pointer items-center rounded-lg border border-accent/60 bg-accent/10 px-4 text-xs font-black uppercase text-accent hover:bg-accent/20 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            {busy ? 'Uploading…' : value ? 'Change photo' : 'Upload photo'}
          </label>
          {value && (
            <button type="button" onClick={() => onChange('')} className="min-h-11 rounded-lg border border-gray-700 px-3 text-xs text-gray-300 hover:border-red-500">Remove</button>
          )}
          <button type="button" onClick={() => setShowLink((v) => !v)} className="min-h-11 px-2 text-xs text-gray-500 underline-offset-2 hover:underline">
            {showLink ? 'Hide link' : 'Paste link'}
          </button>
        </div>
      </div>
      {showLink && (
        <input type="url" inputMode="url" placeholder="https://…" value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
    </div>
  );
}

type MultiProps = {
  label: string;
  /** One URL per line (the existing result_screenshots format). */
  value: string;
  onChange: (value: string) => void;
  folder: string;
};

/** Several screenshots: upload many at once, remove individually, or edit links. */
export function MultiImageUploadField({ label, value, onChange, folder }: MultiProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState('');
  const [showLinks, setShowLinks] = useState(false);
  const urls = value.split('\n').map((s) => s.trim()).filter(Boolean);

  async function handleFiles(list: FileList | null) {
    const files = Array.from(list || []);
    if (files.length === 0) return;
    const added: string[] = [];
    let before = 0;
    let after = 0;
    try {
      for (const [i, file] of files.entries()) {
        setProgress(`Uploading ${i + 1} / ${files.length}…`);
        const { url, bytes } = await uploadImage(file, 'screenshot', folder);
        added.push(url);
        before += file.size;
        after += bytes;
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      if (added.length) {
        onChange([...urls, ...added].join('\n'));
        notify(`${added.length} screenshot${added.length === 1 ? '' : 's'} uploaded (${formatBytes(before)} → ${formatBytes(after)}).`, 'success');
      }
      setProgress('');
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-bold text-gray-300">{label}</span>
      {urls.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {urls.map((url, i) => (
            <div key={url + i} className="relative overflow-hidden rounded-lg border border-gray-700 bg-black">
              <RemoteImage src={url} alt={`Screenshot ${i + 1}`} width={160} height={90} className="h-20 w-full object-cover"
                fallback={<div className="flex h-20 items-center justify-center p-1 text-center text-[10px] text-gray-500">Link</div>} />
              <button type="button" aria-label={`Remove screenshot ${i + 1}`}
                onClick={() => onChange(urls.filter((_, j) => j !== i).join('\n'))}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/80 text-sm text-white">×</button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input ref={fileRef} id={inputId} type="file" accept="image/*" multiple className="sr-only"
          onChange={(e) => { void handleFiles(e.target.files); }} />
        <label htmlFor={inputId} aria-disabled={!!progress}
          className={`flex min-h-11 cursor-pointer items-center rounded-lg border border-accent/60 bg-accent/10 px-4 text-xs font-black uppercase text-accent hover:bg-accent/20 ${progress ? 'pointer-events-none opacity-50' : ''}`}>
          {progress || 'Upload screenshots'}
        </label>
        <button type="button" onClick={() => setShowLinks((v) => !v)} className="min-h-11 px-2 text-xs text-gray-500 hover:underline">
          {showLinks ? 'Hide links' : 'Paste links'}
        </button>
      </div>
      {showLinks && (
        <textarea rows={3} inputMode="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder="One image link per line"
          className="w-full resize-y rounded-lg border border-gray-700 bg-[#121212] px-4 py-3 text-xs text-white outline-none focus:border-accent" />
      )}
    </div>
  );
}

/** Shows Supabase storage used against the free 1 GB (from storage_usage() in SQL 18). */
export function StorageMeterView({ usedBytes, limitBytes = 1024 * 1024 * 1024 }: { usedBytes: number; limitBytes?: number }) {
  const pct = Math.min(100, (usedBytes / limitBytes) * 100);
  const color = pct >= 85 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-400' : 'bg-green-500';
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-bold text-gray-300">Storage used</span>
        <span className="text-gray-400">{formatBytes(usedBytes)} / {formatBytes(limitBytes)}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Storage used">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(pct, 1)}%` }} />
      </div>
    </div>
  );
}
