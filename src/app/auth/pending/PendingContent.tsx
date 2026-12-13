'use client';

import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/Button';
import StatusPage from '@/components/StatusPage';

interface PendingContentProps {
  email: string;
}

export function PendingContent({ email }: PendingContentProps) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const [message, setMessage] = useState('');

  // Auto-check every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [router]);

  const handleCheckStatus = async () => {
    // The button uses aria-disabled (not disabled) so it keeps keyboard focus
    if (isChecking) return;
    setIsChecking(true);
    setMessage('Kontrollerar status...');

    // Refresh the page to check if user has been approved
    router.refresh();

    setTimeout(() => {
      setIsChecking(false);
      setMessage('Status kontrollerad. Om du fortfarande ser denna sida har du inte blivit godkänd än.');
      // Clear message after 5 seconds
      setTimeout(() => setMessage(''), 5000);
    }, 1000);
  };

  const handleSignOut = () => {
    void signOut({ callbackUrl: '/auth/signin' });
  };

  return (
    <StatusPage
      lottieSrc="/animations/Time.lottie"
      title="Ditt konto väntar på godkännande"
      action={null}
      description={
        <>
          <p className="mb-4">
            Ditt konto med e-postadressen <strong>{email}</strong> är registrerat
            men väntar på godkännande från en administratör.
          </p>
          <p className="text-base" style={{ color: 'var(--color-muted)' }}>
            Du kommer automatiskt att få tillgång till webbplatsen så snart en administratör har
            godkänt din begäran. Denna sida kontrollerar automatiskt var 30:e sekund.
          </p>
        </>
      }
    >
      {/* Always rendered so screen readers announce updates to it */}
      <div role="status" aria-live="polite" className="w-full max-w-md">
        {message && (
          <div
            className="p-3 rounded-lg"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--secondary-border)',
              borderWidth: '1px',
              borderStyle: 'solid',
            }}
          >
            <p className="text-sm" style={{ color: 'var(--secondary-text)' }}>
              {message}
            </p>
          </div>
        )}
      </div>

      <div className="w-full max-w-md space-y-3">
        <Button
          onClick={() => {
            void handleCheckStatus();
          }}
          aria-disabled={isChecking}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          variant="primary"
          size="lg"
          fullWidth
        >
          {isChecking ? 'Kontrollerar...' : 'Kontrollera status nu'}
        </Button>

        <Button
          onClick={handleSignOut}
          variant="outline"
          size="lg"
          fullWidth
        >
          Logga ut
        </Button>
      </div>
    </StatusPage>
  );
}
