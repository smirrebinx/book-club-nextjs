import { redirect } from 'next/navigation';

import { APP_NAME } from '@/constants';
import { auth } from '@/lib/auth';

import { PendingContent } from './PendingContent';

export const metadata = {
  title: `Väntar på godkännande - ${APP_NAME}`,
  robots: { index: false },
};

export default async function PendingPage() {
  const session = await auth();

  // If not logged in, redirect to signin
  if (!session?.user) {
    redirect('/auth/signin');
  }

  // If already approved, redirect to home
  if (session.user.isApproved) {
    redirect('/');
  }

  return <PendingContent email={session.user.email || ''} />;
}
