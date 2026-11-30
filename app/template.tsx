import type { ReactNode } from 'react';

/**
 * A template (unlike a layout) is re-created on every page change, so its
 * fade-in plays each time you move between pages.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="dag-page">{children}</div>;
}
