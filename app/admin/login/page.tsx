"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import { supabase } from '../../../lib/supabase';
import '../../management/portal.css';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (loginError) {
        setMessage('Invalid email or password.');
        return;
      }

      const { data: approved, error: approvalError } =
        await supabase.rpc('is_approved_admin');

      if (approvalError || approved !== true) {
        await supabase.auth.signOut();
        setMessage('This management account is not approved.');
        return;
      }

      const { data: role } = await supabase.rpc('my_management_role');
      if (!['owner', 'manager', 'coach'].includes(String(role))) {
        await supabase.auth.signOut();
        setMessage('Viewer accounts cannot open the Management portal.');
        return;
      }

      window.location.replace('/management');
    } catch {
      setMessage('Unable to connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mg mg-login">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <form onSubmit={onSubmit} className="mg-box" noValidate={false}>
          <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={128} height={128} alt="DAG Esports logo" priority /></div>
          <span className="mg-eyebrow">De Ant Gaming</span>
          <h1>Management login</h1>
          <p className="mg-sub">Approved management accounts only</p>
          <div className="mg-form">
            <div>
              <label htmlFor="admin-email">Management email</label>
              <div className="mg-field">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
                <input id="admin-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="manager@example.com" />
              </div>
            </div>
            <div>
              <label htmlFor="admin-password">Password</label>
              <div className="mg-field">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
                <input id="admin-password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
                <button type="button" className="mg-show" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            {message && <p role="alert" className="mg-err">{message}</p>}
            <button type="submit" disabled={busy} className="mg-btn">{busy ? 'Checking account…' : 'Access management →'}</button>
          </div>
          <p className="mg-note"><i aria-hidden="true" />Secure sign-in</p>
        </form>
        <Link href="/" className="mg-backhome">← Back to DAG Home</Link>
      </div>
    </main>
  );
}
