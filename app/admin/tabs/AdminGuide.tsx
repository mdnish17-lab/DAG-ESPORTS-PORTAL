/** Static help for owners, managers and coaches, as short numbered steps. */
const STEPS: Array<[string, string]> = [
  ['Pick the team', 'Use the Working on bar at the top. Every tool then shows and saves only that team.'],
  ['Keep the roster up to date', 'Owner and manager add or edit players and staff in Roster. Coaches can view it.'],
  ['Schedule matches', 'Add upcoming scrims and tournaments in Upcoming. A match never becomes a draw by itself.'],
  ['Enter the result', 'After the match, press Enter result (or use Match log), check both scores and save. Rank and MRO only need date, attendance and screenshots.'],
  ['Rate the players', 'In Player evaluation pick the match, then each player: Played, Benched or Absent (absent needs a short reason), KDA and tap 1–5 for the six KPIs. Coach and manager attendance is recorded too, without ratings.'],
  ['Weekly reports', 'Each week write coach comments and what to improve for every player in Weekly report. They appear on the public Evaluation page. Weekly KPI scores are calculated automatically.'],
  ['Achievements', 'Owner and manager add trophies and placements in Achievements for the team page.'],
  ['Monthly archives', 'At the start of each month, save last month in Monthly archives. Archives are permanent and can be downloaded. The retention check only previews; nothing is deleted automatically.'],
  ['Photos and screenshots', 'Use the Upload buttons. Photos are shrunk on your phone before upload, so storage lasts longer.'],
  ['Your account', 'Change your password in Management → Account settings.'],
];

export default function AdminGuide() {
  return (
    <ol className="op-steps">
      {STEPS.map(([title, text]) => (
        <li key={title} className="op-step"><b>{title}</b><p>{text}</p></li>
      ))}
    </ol>
  );
}
