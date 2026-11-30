'use client';

import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { notify } from '../../lib/feedback';

export default function AdminLogoutButton() {
  const [busy, setBusy] = useState(false);

  async function logOut() {
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      notify('Could not log out: ' + error.message, 'error');
      setBusy(false);
      return;
    }
    window.location.replace('/admin/login');
  }

  return (
    <button
      type="button"
      onClick={logOut}
      disabled={busy}
      className="rounded-lg border border-red-300/40 bg-red-500 px-4 py-2 text-sm font-extrabold text-black transition hover:bg-red-400 disabled:opacity-60"
    >
      {busy ? 'SIGNING OUT...' : 'LOG OUT'}
    </button>
  );
}
