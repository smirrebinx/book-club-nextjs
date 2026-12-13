import StatusPage from '@/components/StatusPage';
import { APP_NAME } from '@/constants';
import { requireApprovedPage } from '@/lib/auth-helpers';

export const metadata = {
  title: `Ingen åtkomst - ${APP_NAME}`,
  robots: { index: false },
};

/**
 * Shown to approved members who try to open an admin page.
 * Pending users are sent to /auth/pending instead (see requireAdminPage).
 */
export default async function ForbiddenPage() {
  await requireApprovedPage();

  return (
    <StatusPage
      imageSrc="/animations/undraw_authentication_1evl.svg"
      title="Ingen åtkomst"
      description={
        <p>Den här sidan är bara för administratörer. Kontakta en administratör om du tror att du borde ha åtkomst.</p>
      }
    />
  );
}
