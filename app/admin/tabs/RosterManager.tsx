"use client";

import { useState, type FormEvent } from 'react';
import { supabase } from '../../../lib/supabase';
import { notify, confirmDialog } from '../../../lib/feedback';
import RemoteImage from '../../../lib/RemoteImage';
import { ROLES, calcAge } from '../shared';

type Props = {
  activeTeam: string;
  roster: any[];
  canRoster: boolean;
  /** Reload roster, matches and achievements after a change. */
  onChanged: () => void;
};

const emptyEdit = {
  ign: '', role: 'Midlaner', main_hero: '', image_url: '',
  full_name: '', age: '', stay: '', achievements: '',
  date_of_birth: '', mlbb_id: '', mlbb_server: '',
};

/** Roster tab: add, edit and remove team members (Owner / Manager only). */
export default function RosterManager({ activeTeam, roster, canRoster, onChanged }: Props) {
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // --- New Player Form State ---
  const [newIgn, setNewIgn] = useState('');
  const [newRole, setNewRole] = useState('Midlaner');
  const [newMainHero, setNewMainHero] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newDob, setNewDob] = useState('');
  const [newMlbbId, setNewMlbbId] = useState('');
  const [newServer, setNewServer] = useState('');
  const [newStay, setNewStay] = useState('');
  const [newAchievements, setNewAchievements] = useState('');

  // --- Edit Player Form State ---
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState(emptyEdit);

  async function handleAddPlayer(e: FormEvent) {
    e.preventDefault();
    if (!canRoster) { notify('Only a manager or owner can update the roster.', 'error'); return; }
    if (!newIgn.trim()) return;
    setAddingPlayer(true);
    const { error } = await supabase.from('players').insert({
      team: activeTeam, ign: newIgn.trim(), role: newRole,
      main_hero: newMainHero.trim().toUpperCase() || null, image_url: newImageUrl.trim() || null,
      full_name: newFullName.trim() || null, age: newDob ? calcAge(newDob) : null,
      stay: newStay.trim() || null, achievements: newAchievements.trim() || null,
      date_of_birth: newDob || null, mlbb_id: newMlbbId.trim() || null, mlbb_server: newServer.trim() || null,
    });
    setAddingPlayer(false);
    if (error) { notify('Could not add member: ' + error.message, 'error'); return; }
    notify(`${newIgn.trim()} added to ${activeTeam}.`, 'success');
    setNewIgn(''); setNewRole('Midlaner'); setNewMainHero(''); setNewImageUrl('');
    setNewFullName(''); setNewStay(''); setNewAchievements('');
    setNewDob(''); setNewMlbbId(''); setNewServer('');
    onChanged();
  }

  async function removePlayer(id: number, ign: string) {
    if (!canRoster) return;
    const ok = await confirmDialog({
      title: `Remove ${ign}?`,
      message: `${ign} will be removed from the ${activeTeam} roster.`,
      confirmLabel: 'Remove',
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.from('players').delete().eq('id', id);
    if (error) { notify('Remove failed: ' + error.message, 'error'); return; }
    notify(`${ign} removed.`, 'success');
    onChanged();
  }

  function startEdit(p: any) {
    if (!canRoster) return;
    setEditingId(p.id);
    setEditForm({
      ign: p.ign || '', role: p.role || 'Midlaner', main_hero: (p.main_hero || '').toUpperCase(), image_url: p.image_url || '',
      full_name: p.full_name || '', age: p.age != null ? String(p.age) : '', stay: p.stay || '', achievements: p.achievements || '',
      date_of_birth: p.date_of_birth || '', mlbb_id: p.mlbb_id || '', mlbb_server: p.mlbb_server || '',
    });
  }

  async function saveEdit(id: number) {
    if (!canRoster) return;
    if (!editForm.ign.trim()) { notify('IGN cannot be empty.', 'error'); return; }
    setSavingEdit(true);
    const { error } = await supabase.from('players').update({
      ign: editForm.ign.trim(), role: editForm.role, main_hero: editForm.main_hero.trim().toUpperCase() || null,
      image_url: editForm.image_url.trim() || null, full_name: editForm.full_name.trim() || null,
      age: editForm.date_of_birth ? calcAge(editForm.date_of_birth) : editForm.age ? Number(editForm.age) : null, stay: editForm.stay.trim() || null,
      achievements: editForm.achievements.trim() || null,
      date_of_birth: editForm.date_of_birth || null, mlbb_id: editForm.mlbb_id.trim() || null, mlbb_server: editForm.mlbb_server.trim() || null,
    }).eq('id', id);
    setSavingEdit(false);
    if (error) { notify('Failed to update player: ' + error.message, 'error'); return; }
    notify('Player details saved.', 'success');
    setEditingId(null);
    onChanged();
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-fadeIn">
      {canRoster && <div className="bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 xl:col-span-1 h-fit shadow-xl">
        <h3 className="font-bold text-accent uppercase tracking-wider mb-4">Add New Member</h3>
        <form onSubmit={handleAddPlayer} className="flex flex-col gap-3">
          <input type="text" placeholder="IGN *" value={newIgn} onChange={(e) => setNewIgn(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none" required />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none">
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="text" placeholder="Full Name" value={newFullName} onChange={(e) => setNewFullName(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none" />
          <div>
            <label className="text-[10px] text-gray-500 uppercase tracking-wider">Date of Birth</label>
            <input type="date" value={newDob} onChange={(e) => setNewDob(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none w-full mt-1" />
            {newDob && <p className="text-xs text-gray-400 mt-1">Age: <span className="text-white font-bold">{calcAge(newDob) ?? '—'}</span> (calculated automatically)</p>}
          </div>
          <div className="flex flex-col gap-3 min-[400px]:flex-row">
            <input type="text" inputMode="numeric" placeholder="MLBB ID" value={newMlbbId} onChange={(e) => setNewMlbbId(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none w-full min-[400px]:w-1/2" />
            <input type="text" inputMode="numeric" placeholder="Server" value={newServer} onChange={(e) => setNewServer(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none w-full min-[400px]:w-1/2" />
          </div>
          <input type="text" placeholder="Location / Stay" value={newStay} onChange={(e) => setNewStay(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none" />
          <input type="text" placeholder="SIGNATURE HERO" aria-label="Signature Hero" value={newMainHero} onChange={(e) => setNewMainHero(e.target.value.toUpperCase())} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none" />
          <input type="text" placeholder="Image URL" value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none" />
          <textarea placeholder="Achievements (one per line)" value={newAchievements} onChange={(e) => setNewAchievements(e.target.value)} rows={2} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 text-sm outline-none resize-none" />
          <button type="submit" disabled={addingPlayer} className="min-h-11 disabled:opacity-50 bg-green-700 hover:bg-green-600 font-bold uppercase tracking-wider py-2 rounded text-sm mt-2 transition-colors">
            {addingPlayer ? 'Adding...' : '+ Add Member'}
          </button>
        </form>
      </div>}

      <div className={`bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 shadow-xl ${canRoster ? 'xl:col-span-2' : 'xl:col-span-3'}`}>
        <h3 className="font-bold text-accent uppercase tracking-wider mb-4">Current Roster ({roster.length})</h3>
        {roster.length === 0 ? (
          <p className="text-gray-500 italic text-sm">No members in roster.</p>
        ) : (
          <div className="flex flex-col gap-3 md:max-h-[600px] md:overflow-y-auto md:pr-2">
            {roster.map((p) => (
              <div key={p.id} className="bg-[#121212] border border-gray-800 rounded-lg p-4">
                {canRoster && editingId === p.id ? (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      <input type="text" value={editForm.ign} onChange={(e) => setEditForm({ ...editForm, ign: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="IGN" />
                      <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs">
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <input type="text" value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="Full Name" />
                      <input type="text" value={editForm.stay} onChange={(e) => setEditForm({ ...editForm, stay: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="Stay" />
                      <input type="text" value={editForm.main_hero} onChange={(e) => setEditForm({ ...editForm, main_hero: e.target.value.toUpperCase() })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="SIGNATURE HERO" aria-label="Signature Hero" />
                      <input type="text" value={editForm.image_url} onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs sm:col-span-2" placeholder="Image URL" />
                      <input type="text" value={editForm.mlbb_id} onChange={(e) => setEditForm({ ...editForm, mlbb_id: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="MLBB ID" />
                      <input type="text" value={editForm.mlbb_server} onChange={(e) => setEditForm({ ...editForm, mlbb_server: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs" placeholder="Server" />
                      <input type="date" value={editForm.date_of_birth} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs sm:col-span-2" title="Date of Birth" />
                      {editForm.date_of_birth && <p className="text-xs text-gray-400 sm:col-span-2 self-center">Age: <span className="text-white font-bold">{calcAge(editForm.date_of_birth) ?? '—'}</span> (auto)</p>}
                      <textarea value={editForm.achievements} onChange={(e) => setEditForm({ ...editForm, achievements: e.target.value })} rows={2} placeholder="Achievements" className="min-h-11 bg-[#1a1a1a] border border-gray-700 rounded px-2 py-2 text-white text-xs sm:col-span-2 md:col-span-4 resize-none" />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button type="button" onClick={() => setEditingId(null)} className="min-h-11 bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold uppercase px-4 py-2 rounded transition-colors">Cancel</button>
                      <button type="button" onClick={() => saveEdit(p.id)} disabled={savingEdit} className="min-h-11 bg-blue-700 disabled:opacity-50 hover:bg-blue-600 text-white text-xs font-bold uppercase px-4 py-2 rounded transition-colors">Save Details</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      <RemoteImage src={p.image_url} alt={p.ign} width={40} height={40}
                        className="w-10 h-10 rounded-full object-cover object-top border border-accent flex-shrink-0"
                        fallback={<div className="w-10 h-10 rounded-full bg-accent-deep border border-accent flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold">{p.ign ? p.ign.charAt(0).toUpperCase() : '?'}</span>
                        </div>} />
                      <div className="min-w-0">
                        <p className="font-bold">{p.ign} <span className="text-accent text-xs ml-1">({p.role})</span></p>
                        <p className="text-xs text-gray-400">{p.full_name || 'No Name'} {(calcAge(p.date_of_birth) ?? p.age) ? `· ${calcAge(p.date_of_birth) ?? p.age}y` : ''} {p.stay ? `· ${p.stay}` : ''}</p>
                        {p.mlbb_id && <p className="text-[10px] text-gray-500">MLBB {p.mlbb_id}{p.mlbb_server ? ` (${p.mlbb_server})` : ''}</p>}
                      </div>
                    </div>
                    {canRoster && <div className="grid grid-cols-2 gap-2 sm:flex">
                      <button type="button" onClick={() => startEdit(p)} className="min-h-11 bg-blue-900/50 hover:bg-blue-800 text-blue-300 text-xs px-4 rounded font-bold transition-colors">Edit</button>
                      <button type="button" onClick={() => removePlayer(p.id, p.ign)} className="min-h-11 bg-red-900/50 hover:bg-red-800 text-red-300 text-xs px-4 rounded font-bold transition-colors">Remove</button>
                    </div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
