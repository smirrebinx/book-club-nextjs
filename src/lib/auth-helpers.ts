import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { UserFacingError } from "@/lib/errors";

/**
 * Get the current session or throw an error
 * Use this in Server Components and Server Actions
 */
export async function requireAuth() {
  const session = await auth();

  if (!session?.user) {
    throw new UserFacingError('Inte autentiserad');
  }

  return session;
}

/**
 * Require an approved admin or throw an error.
 * Use this in admin-only Server Actions and API routes.
 * The approval check is a safeguard: admins are normally always approved.
 */
export async function requireAdmin() {
  const session = await requireAuth();

  if (session.user.role !== 'admin' || !session.user.isApproved) {
    throw new UserFacingError('Åtkomst nekad. Endast administratörer tillåtna.');
  }

  return session;
}

/**
 * Require approved user or throw an error
 * Use this for features that require user approval
 */
export async function requireApproved() {
  const session = await requireAuth();

  if (!session.user.isApproved) {
    throw new UserFacingError('Ditt konto väntar på godkännande');
  }

  return session;
}

/**
 * Page guard for Server Component pages that only approved members may see.
 * Redirects instead of throwing. Call it in the page itself, not only in a
 * layout: layouts don't re-render on client navigation.
 */
export async function requireApprovedPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/auth/signin');
  }
  if (!session.user.isApproved) {
    redirect('/auth/pending');
  }

  return session;
}

/**
 * Page guard for admin Server Component pages: only approved admins get
 * through. Call it in each admin page, not only in the admin layout.
 * - not logged in → sign-in page
 * - not approved (whatever the role) → pending page
 * - approved but not admin → "no access" page
 */
export async function requireAdminPage() {
  const session = await requireApprovedPage();

  if (session.user.role !== 'admin') {
    redirect('/auth/forbidden');
  }

  return session;
}

/**
 * Check if current user is an approved admin (without throwing)
 * Use this for conditional rendering
 */
export async function isAdmin() {
  const session = await auth();
  return session?.user?.role === 'admin' && session.user.isApproved === true;
}

/**
 * Check if current user is approved (without throwing)
 * Use this for conditional rendering
 */
export async function isApproved() {
  const session = await auth();
  return session?.user?.isApproved === true;
}
