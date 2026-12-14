import { submitRequest } from '../app/join/actions';
import { TEAM_DIVISIONS } from './teamTheme';
const input='mt-2 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-white';
export default function PortalRequestForm({kind,result}:{kind:'recruitment'|'partnership';result?:string}) {
 const player=kind==='recruitment';
 return <form action={submitRequest} className="mt-6 grid gap-5 rounded-3xl border border-white/10 bg-[#191414] p-5 sm:p-8">
  {result && <p role="status" className="rounded-xl border border-white/15 p-3 text-sm">{result==='sent'?'Your request was received. DAG management may contact you by email.':result==='invalid'?'Please check the required fields and try again.':'Submission unavailable. Please try again later.'}</p>}
  <input type="hidden" name="kind" value={kind}/>
  <label className="hidden" aria-hidden="true">Leave blank<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label>
  <label>{player?'In-game name (IGN)':'Organization / contact name'}<input className={input} name="display_name" required minLength={2} maxLength={80}/></label>
  <label>Contact email<input className={input} name="email" type="email" required maxLength={254}/></label>
  {player && <div className="grid gap-4 sm:grid-cols-2">
   <label>Preferred team<select name="team" className={input} required><option value="Any team">Any team</option>{Object.entries(TEAM_DIVISIONS).map(([division,teams])=><optgroup key={division} label={division}>{teams.map(t=><option key={t}>{t}</option>)}</optgroup>)}</select></label>
   <label>Main role<select name="player_role" className={input} required>{['Jungler','Midlaner','Roamer','Goldlaner','Explaner','Flex'].map(r=><option key={r}>{r}</option>)}</select></label>
   <label className="sm:col-span-2">Current rank<input className={input} name="player_rank" required minLength={2} maxLength={60}/></label>
  </div>}
  <label>{player?'Experience and availability':'Partnership proposal'}<textarea className={input} name="details" required minLength={10} maxLength={1200} rows={5}/></label>
  <label className="flex items-start gap-3 text-sm leading-6 text-gray-300"><input name="consent" value="yes" type="checkbox" required className="mt-1 size-5 shrink-0"/>I agree that DAG may store this submission and use it to review my request and contact me. Do not include passwords, identity numbers or sensitive information. If under 18, obtain parent or guardian permission before submitting.</label>
  <button className="min-h-12 rounded-xl bg-red-700 px-5 py-3 font-bold hover:bg-red-600">Submit {player?'application':'proposal'}</button>
 </form>;
}
