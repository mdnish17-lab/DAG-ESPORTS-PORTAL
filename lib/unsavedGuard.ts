'use client';

import { confirmDialog } from './feedback';

/**
 * Lets an editing panel (e.g. Player Evaluation) tell the surrounding workspace
 * that it holds unsaved work, so switching admin tabs or teams asks first.
 */
const guards = new Map<string, string>();

export function setUnsavedWork(key: string, message: string | null) {
  if (message) guards.set(key, message);
  else guards.delete(key);
}

export function hasUnsavedWork() {
  return guards.size > 0;
}

/** Resolves true when it is safe to leave (nothing unsaved, or the user agreed to discard). */
export async function confirmLeaveUnsaved(): Promise<boolean> {
  if (guards.size === 0) return true;
  const ok = await confirmDialog({
    title: 'Unsaved changes',
    message: [...guards.values()].join('\n') + '\n\nLeave and discard these changes?',
    confirmLabel: 'Discard changes',
    cancelLabel: 'Keep editing',
    danger: true,
  });
  if (ok) guards.clear();
  return ok;
}
