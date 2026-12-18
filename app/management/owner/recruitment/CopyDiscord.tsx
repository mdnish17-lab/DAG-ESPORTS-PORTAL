'use client';
import { useState } from 'react';

export default function CopyDiscord({ name }: { name: string }) {
  const [msg, setMsg] = useState('');
  if (!name) return <span className="act dc off">Discord<small>Not given</small></span>;
  return <button type="button" className="act dc" title="Copy Discord username" onClick={async () => {
    try { await navigator.clipboard.writeText(name); setMsg('Copied'); } catch { setMsg(name); }
    window.setTimeout(() => setMsg(''), 2500);
  }}>Discord<small>{msg || 'Copy @' + name}</small></button>;
}
