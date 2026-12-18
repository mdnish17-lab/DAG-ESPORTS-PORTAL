import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from './supabase-server';
import { requireAdmin } from './require-admin';

export type ReviewerRole = 'owner' | 'manager' | 'coach';
export const REVIEWER_ROLES: readonly ReviewerRole[] = ['owner', 'manager', 'coach'];

/** Application Inbox access: the owner, managers and coaches. Database policies enforce the same rule. */
export async function requireApplicationReviewer(): Promise<ReviewerRole> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: role, error } = await supabase.rpc('my_management_role');
  if (error || !REVIEWER_ROLES.includes(role as ReviewerRole)) redirect('/management');
  return role as ReviewerRole;
}
