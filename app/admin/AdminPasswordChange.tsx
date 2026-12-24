"use client";

import { useEffect, useState, type FormEvent } from 'react';
import type React from 'react';
import { supabase } from '../../lib/supabase';

const MIN_PASSWORD_LENGTH = 6;

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  minLength?: number;
};

const ICON_LOCK = <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>;
const ICON_SHIELD = <><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" /><path d="m9 12 2 2 4-4" /></>;

function PasswordField({ id, label, value, onChange, autoComplete, minLength, hint, icon }: PasswordFieldProps & { hint?: string; icon: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id}>{label}{hint && <small>{hint}</small>}</label>
      <div className="mg-field">
        <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
        <input id={id} type={visible ? 'text' : 'password'} required minLength={minLength} autoComplete={autoComplete}
          value={value} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="mg-show" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible}
          onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
      </div>
    </div>
  );
}

/** 0 = empty, 1 too weak … 4 strong. Only a hint; Supabase applies the real rules. */
function strength(p: string) {
  if (!p) return 0;
  let s = p.length >= MIN_PASSWORD_LENGTH ? 1 : 0;
  if (p.length >= 10) s++;
  if (/\d/.test(p) && /[a-zA-Z]/.test(p)) s++;
  if (/[^a-zA-Z0-9]/.test(p) && p.length >= 12) s++;
  return Math.max(1, Math.min(4, s));
}
const STRENGTH_WORDS = ['', 'Too weak', 'Okay', 'Good', 'Strong password'];

export default function AdminPasswordChange() {
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordFieldVersion, setPasswordFieldVersion] = useState(0);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (active) setEmail(user?.email || '');
    });
    return () => { active = false; };
  }, []);

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setMessage('');
    setSuccess(false);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setMessage(`Use at least ${MIN_PASSWORD_LENGTH} characters for your new password.`);
      return;
    }
    if (newPassword === currentPassword) {
      setMessage('Your new password must differ from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user?.email) throw new Error('Your session has expired. Please sign in again.');
      const { data: approved, error: approvalError } = await supabase.rpc('is_approved_admin');
      if (approvalError || approved !== true) throw new Error('This account is not approved for DAG management.');
      // Supabase validates current_password. Passwords are never saved in app tables.
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        current_password: currentPassword,
      });
      if (error) throw error;
      setSuccess(true);
      setMessage('Password updated successfully. Use the new password next time you sign in.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFieldVersion((version) => version + 1); // Hide all fields again after success.
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Password update failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const level = strength(newPassword);
  return (
    <div className="ac-grid">
      <section className="ac-card" aria-labelledby="pw-title">
        <h2 id="pw-title">Change password</h2>
        <p className="s">Only for the account you are signed in with{email ? ` (${email})` : ''}.</p>
        <form key={passwordFieldVersion} onSubmit={changePassword} className="mg-form">
          <PasswordField id="current-password" label="Current password" value={currentPassword}
            onChange={setCurrentPassword} autoComplete="current-password" icon={ICON_LOCK} />
          <div>
            <PasswordField id="new-password" label="New password" hint={`at least ${MIN_PASSWORD_LENGTH} characters`} value={newPassword}
              onChange={setNewPassword} autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} icon={ICON_SHIELD} />
            <div className="meter" data-s={level} aria-hidden="true"><i /><i /><i /><i /></div>
            <p className="mtxt" aria-live="polite">{!newPassword ? 'Use 12+ characters with numbers and symbols for a strong password.'
              : newPassword.length < MIN_PASSWORD_LENGTH ? `Too short: at least ${MIN_PASSWORD_LENGTH} characters.`
              : STRENGTH_WORDS[level] + (level < 4 ? ' · longer with numbers and symbols is safer' : '')}</p>
          </div>
          <div>
            <PasswordField id="confirm-password" label="Confirm new password" value={confirmPassword}
              onChange={setConfirmPassword} autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} icon={ICON_SHIELD} />
            {confirmPassword && <p className={`match ${confirmPassword === newPassword ? 'ok' : 'no'}`} aria-live="polite">
              {confirmPassword === newPassword ? '✓ Passwords match' : 'Passwords do not match yet'}</p>}
          </div>
          {message && <p role="status" className={success ? 'ok-msg' : 'mg-err'}>{message}</p>}
          <button type="submit" disabled={busy || !email} className="mg-btn">{busy ? 'Updating password…' : 'Change my password'}</button>
        </form>
      </section>
      <section className="ac-card" aria-labelledby="safe-title">
        <h2 id="safe-title">Keep your account safe</h2>
        <ul className="tips">
          <li><svg viewBox="0 0 24 24" aria-hidden="true">{ICON_LOCK}</svg><span>Use a long, unique password (12+ characters). Don&apos;t reuse one from another site.</span></li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M17 8l4 4M21 8l-4 4" /></svg><span>Never share your password with another manager or coach.</span></li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" /></svg><span>Forgot your password? An authorized Supabase project administrator can help recover the account.</span></li>
          <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" /></svg><span>On a shared phone or computer, always log out when you finish.</span></li>
        </ul>
      </section>
    </div>
  );
}
