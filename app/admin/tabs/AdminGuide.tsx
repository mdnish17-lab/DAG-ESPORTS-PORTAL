/** Static help text for coaches and managers. */
export default function AdminGuide() {
  return (
    <div className="bg-[#1a1a1a]/80 backdrop-blur p-5 sm:p-8 rounded-xl border border-gray-800 shadow-xl">
      <h2 className="text-2xl font-extrabold text-accent uppercase mb-4">Coach / Manager Guide</h2>
      <div className="space-y-4 text-gray-300">
        <p><strong>Management Permissions:</strong> Owner and Manager control roster, achievements, and deletes; Coach can register matches and evaluate players; Viewer has read-only access. Authorized roles are enforced by Supabase policies.</p>
        <p><strong>1. Managing the Roster:</strong> Go to Roster to add players or coaches. Make sure you are in the correct team view (Ladies or Montrix) before adding them.</p>
        <p><strong>2. Match Result Confirmation:</strong> Scheduled matches never become draws automatically. After a match, select Enter result, verify both scores and save to Match Log. Then evaluate participating players.</p>
        <p><strong>3. Player Attendance:</strong> In Player Evaluation, select an already registered match and mark each player (and coach / manager) as Played, Benched, or Absent. If someone is absent, you must write a short remark (e.g., "Sick", "Injury", "Personal"). Absent members do NOT count toward attendance rate.</p>
        <p><strong>Evaluation Progress Tracker:</strong> In Match Log, check which matches still need player assessments. Select Continue evaluation to rate missing players. Benched and Absent statuses count as recorded; Played needs all six KPI scores.</p>
        <p><strong>4. Player Evaluation System:</strong> Choose a registered match and a player, then use the large 1–5 rating scales for all six coach-assessed KPIs: Mechanics, Macro, Communication, Role Execution, Discipline and Hero Pool. Ratings are weighted using the Excel workbook and combined with attendance for Overall Evaluation.</p>
        <p><strong>5. Management Attendance:</strong> Coach and Manager are marked Present or Absent in Player Evaluation (absence needs a remark). Their attendance percentage is shown on the Evaluation page. They are not rated.</p>
        <p><strong>6. Automatic Weekly Performance:</strong> Register each completed match first, then save each player evaluation in the separate tab. The public Evaluation graph automatically averages assessed matches by Monday–Sunday week. No separate Weekly KPI entry is needed. Existing historical reviews are kept as an archive.</p>
        <p><strong>7. Weekly Coach Reports:</strong> Approved coaches can write a weekly comment and next-week improvement goals for each player in Weekly Report. These notes appear on the public Evaluation page. Coach access must be enabled individually in Supabase.</p>
        <p><strong>8. Team Achievements:</strong> Add tournament placements in the Achievements tab to display them on the Achievement page.</p>
        <p><strong>Photos &amp; screenshots:</strong> Use the Upload buttons instead of pasting links. Photos are shrunk automatically on your phone before upload (a 4 MB screenshot becomes about 200 KB), so storage lasts much longer. Pasting a link still works.</p>
        <p><strong>Draft (picks &amp; bans):</strong> In Match Log, open “Draft — picks &amp; bans” to record each side’s picks and bans. They feed the public Stats page (head-to-head and hero stats). Optional — leave it empty if you didn’t track the draft.</p>
        <p><strong>Monthly Archives:</strong> At the start of each month, open Monthly Archives and archive the previous month. The archive is a permanent copy of matches, assessments, attendance, reports and screenshots. It can be downloaded but never edited. The 3-month retention check is a preview only — nothing is deleted automatically.</p>
        <p><strong>9. Account Settings:</strong> Manage your password from Management → Account Settings, outside the coaching workspace.</p>
      </div>
    </div>
  );
}
