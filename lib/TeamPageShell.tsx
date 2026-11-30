'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import TeamNavigation from './TeamNavigation';
import TeamSelector from './TeamSelector';
import TeamLogo from './TeamLogo';
import { getTeamTheme, themeStyle } from './teamTheme';

type Props = {
  team: string;
  onTeamChange: (team: string) => void;
  /** Page name under the team title, e.g. "Roster". */
  section: string;
  /** Route of this page, highlights the active tab. */
  current: string;
  /** Optional extra layer drawn over the wallpaper (Evaluation uses a rating glow). */
  backdrop?: ReactNode;
  children: ReactNode;
};

/**
 * Shared layout for Team Performance, Roster, Achievement and Evaluation:
 * wallpaper, team switcher, team banner and tabs. One place to tune mobile layout.
 */
export default function TeamPageShell({ team, onTeamChange, section, current, backdrop, children }: Props) {
  const theme = getTeamTheme(team);
  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-x-clip bg-[#0a0508] px-4 pb-24 pt-6 text-white sm:px-6 sm:pt-10 md:px-10 md:pt-16" style={themeStyle(team)}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center">
        <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#121212]/90 via-[#121212]/80 to-[#121212]" />
        {/* Blur is GPU-heavy on phones, so it is only applied from the md breakpoint up. */}
        <Image key={team} src={theme.logo} alt="" width={900} height={900} sizes="(min-width: 768px) 70vw, 120vw"
          className="z-0 w-[120vw] max-w-none object-contain opacity-10 mix-blend-lighten md:w-[70vw] md:opacity-15 md:blur-[2px]" />
        {backdrop}
      </div>

      <div className="relative z-10 flex w-full max-w-5xl min-w-0 flex-col items-center">
        <div className="mb-4 flex w-full justify-center sm:mb-6">
          <TeamSelector value={team} onChange={onTeamChange} />
        </div>

        <header className="relative mb-6 flex w-full flex-col-reverse items-center justify-between gap-4 overflow-hidden rounded-2xl border border-accent/30 bg-accent-deep/80 p-5 text-center shadow-[0_10px_50px_var(--accent-glow-soft)] backdrop-blur-md sm:mb-8 sm:p-8 md:flex-row md:gap-8 md:p-10 md:text-left">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative min-w-0">
            <p className="mb-2 text-[10px] uppercase tracking-[0.35em] text-gray-400 sm:text-xs sm:tracking-[0.4em]">De Ant Gaming</p>
            <h1 key={team} className="dag-title-sweep break-words bg-gradient-to-r from-accent via-accent-dark to-white bg-clip-text text-3xl font-black uppercase leading-tight text-transparent drop-shadow-lg sm:text-5xl md:text-6xl">{team}</h1>
            <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-gray-300 sm:text-sm">{section}</p>
          </div>
          <span key={team} className="dag-float relative block animate-fadeIn">
            <TeamLogo team={team} size={176} fluid priority className="h-24 w-24 ring-4 sm:h-36 sm:w-36 md:h-44 md:w-44" />
          </span>
        </header>

        <TeamNavigation current={current} team={team} />

        {children}
      </div>
    </main>
  );
}
