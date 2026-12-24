'use client';

import Image from 'next/image';
import { TEAM_DIVISIONS, getTeamTheme } from '../../lib/teamTheme';

const DIVISION_OF: Record<string, string> = Object.fromEntries(
  Object.entries(TEAM_DIVISIONS).flatMap(([d, names]) => names.map((t) => [t, d])),
);

/** "Working on" bar: the team being edited, plus one tap to switch team. */
export default function TeamBar({ team, onChange }: { team: string; onChange: (team: string) => void }) {
  const theme = getTeamTheme(team);
  return (
    <section className="mg-team" style={{ ['--tc' as string]: theme.accent }} aria-label="Team you are working on">
      <div className="mg-tcur">
        <Image key={team} src={theme.logo} alt="" width={92} height={92} />
        <div><p>Working on</p><b>{team}</b><small>{DIVISION_OF[team]}</small></div>
      </div>
      <div className="mg-tpick" role="radiogroup" aria-label="Team">
        {Object.values(TEAM_DIVISIONS).flat().map((name) => {
          const th = getTeamTheme(name);
          return (
            <button key={name} type="button" role="radio" aria-checked={name === team} onClick={() => onChange(name)} style={{ ['--c' as string]: th.accent }}>
              <Image src={th.logo} alt="" width={56} height={56} />{name.replace('DAG ', '')}
            </button>
          );
        })}
      </div>
    </section>
  );
}
