"use client";

import { useState, type FormEvent } from 'react';
import { supabase } from '../../../lib/supabase';
import { notify } from '../../../lib/feedback';
import RemoteImage from '../../../lib/RemoteImage';
import { ImageUploadField } from '../../../lib/ImageUploadField';
import { malaysiaToday } from '../../../lib/recruitment';

type Props = {
  activeTeam: string;
  achievements: any[];
  canAchievements: boolean;
  onChanged: () => void;
  onDelete: (id: number) => void;
};

/** Achievements tab: add and remove team tournament placements. */
export default function AchievementsManager({ activeTeam, achievements, canAchievements, onChanged, onDelete }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [achDate, setAchDate] = useState(malaysiaToday);
  const [achPlacement, setAchPlacement] = useState('Champion');
  const [customPlacement, setCustomPlacement] = useState('');
  const [achTournament, setAchTournament] = useState('');
  const [achVenue, setAchVenue] = useState('');
  const [achImage, setAchImage] = useState('');

  async function handleAddAchievement(e: FormEvent) {
    e.preventDefault();
    if (!canAchievements) { notify('Only a manager or owner can manage achievements.', 'error'); return; }
    const finalPlacement = achPlacement === 'Others' ? customPlacement.trim() : achPlacement;
    if (!finalPlacement) { notify('Please specify the placement.', 'error'); return; }

    setSubmitting(true);
    const { data, error } = await supabase.from('team_achievements').insert({
      team: activeTeam,
      date: achDate,
      placement: finalPlacement,
      tournament: achTournament.trim(),
      venue: achVenue.trim() || null,
      image_url: achImage.trim() || null,
    }).select();
    setSubmitting(false);

    if (error) { notify('Failed to add achievement: ' + error.message, 'error'); return; }
    if (!data || data.length === 0) { notify('Nothing was saved. This is usually a permission (RLS) problem on team_achievements.', 'error'); return; }
    notify('Achievement added.', 'success');
    setAchDate(malaysiaToday()); setAchPlacement('Champion'); setCustomPlacement(''); setAchTournament(''); setAchVenue(''); setAchImage('');
    onChanged();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
      {canAchievements && <div className="bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 h-fit shadow-xl">
        <h3 className="font-bold text-accent uppercase mb-4">Add Team Achievement</h3>
        <form onSubmit={handleAddAchievement} className="flex flex-col gap-3">
          <input type="date" value={achDate} onChange={(e) => setAchDate(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none" required />

          <div className="flex flex-col gap-3 sm:flex-row">
            <select value={achPlacement} onChange={(e) => setAchPlacement(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none flex-1 text-sm">
              <option value="Champion">Champion</option>
              <option value="2nd Place">2nd Place</option>
              <option value="3rd Place">3rd Place</option>
              <option value="4th Place">4th Place</option>
              <option value="Others">Others (Type your own)...</option>
            </select>
            {achPlacement === 'Others' && (
              <input type="text" placeholder="Type placement *" value={customPlacement} onChange={(e) => setCustomPlacement(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none flex-1 text-sm" required />
            )}
          </div>

          <input type="text" placeholder="Tournament Name" value={achTournament} onChange={(e) => setAchTournament(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none" required />
          <input type="text" placeholder="Venue (e.g. Kuala Lumpur, Online)" value={achVenue} onChange={(e) => setAchVenue(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none" />
          <ImageUploadField label="Achievement photo (optional)" value={achImage} onChange={setAchImage} kind="screenshot" folder="achievements" />
          <button type="submit" disabled={submitting} className="min-h-11 disabled:opacity-50 bg-yellow-700 hover:bg-yellow-600 font-bold uppercase py-2 rounded mt-2 text-white">Save Achievement</button>
        </form>
      </div>}

      <div className="bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 shadow-xl">
        <h3 className="font-bold text-accent uppercase mb-4">Past Achievements</h3>
        <div className="flex flex-col gap-3">
          {achievements.length === 0 && <p className="text-gray-500 italic text-sm">No achievements yet.</p>}
          {achievements.map((a) => (
            <div key={a.id} className="bg-[#121212] border border-gray-800 p-4 rounded flex justify-between items-center gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <RemoteImage src={a.image_url} alt="" width={48} height={48} className="w-12 h-12 shrink-0 object-cover rounded"
                  fallback={<div className="flex w-12 h-12 shrink-0 items-center justify-center rounded bg-yellow-900/20 text-xl">🏆</div>} />
                <div className="min-w-0">
                  <p className="text-yellow-500 font-black">{a.placement}</p>
                  <p className="text-sm font-bold">{a.tournament || a.venue}</p>
                  {a.tournament && a.venue && <p className="text-xs text-gray-400">📍 {a.venue}</p>}
                  <p className="text-xs text-gray-500">{a.date}</p>
                </div>
              </div>
              {canAchievements && <button type="button" onClick={() => onDelete(a.id)} className="min-h-10 shrink-0 bg-red-900 text-red-300 text-xs px-3 py-1.5 rounded">Delete</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
