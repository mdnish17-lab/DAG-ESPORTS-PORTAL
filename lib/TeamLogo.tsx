import Image from 'next/image';
import { getTeamTheme } from './teamTheme';

/**
 * Round team logo. Every DAG logo is a square picture with its own dark
 * background, so it is cropped to a circle (slightly zoomed so no square
 * corners peek out) with a thin team-coloured ring. Use this everywhere a
 * logo is shown as a badge.
 */
export default function TeamLogo({ team, size, className = '', priority = false, alt, fluid = false }: {
  team: string; size: number; className?: string; priority?: boolean; alt?: string;
  /** Size comes from className (e.g. "h-24 w-24 md:h-44 md:w-44"); `size` is the largest one. */
  fluid?: boolean;
}) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full bg-black ring-2 ring-accent/50 shadow-[0_8px_30px_-8px_var(--accent-glow)] ${className}`}
      style={fluid ? undefined : { width: size, height: size }}
    >
      <Image src={getTeamTheme(team).logo} alt={alt ?? `${team} logo`} width={size * 2} height={size * 2} priority={priority}
        sizes={`${size}px`} className="h-full w-full scale-[1.06] object-cover" />
    </span>
  );
}
