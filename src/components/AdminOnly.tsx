import { isAdmin } from '@/lib/auth-helpers';

interface AdminOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Server component that only renders children if user is an approved admin
 * Use this for conditional rendering of admin-only UI elements
 */
export default async function AdminOnly({ children, fallback = null }: AdminOnlyProps) {
  if (!(await isAdmin())) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
