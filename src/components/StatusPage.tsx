import Image from 'next/image';
import Link from 'next/link';

import LottieAnimation from '@/components/LottieAnimation';

import type { ReactNode } from 'react';

type StatusMedia =
  | { lottieSrc: string; imageSrc?: never }
  | { imageSrc: string; lottieSrc?: never };

type StatusPageProps = StatusMedia & {
  title: string;
  description: ReactNode;
  /**
   * Accessible label for the animation/image. Omit (the usual case) to mark it
   * decorative when the heading and text already say everything.
   */
  mediaLabel?: string;
  /** Primary link button. Pass `null` to hide it (e.g. when `children` has its own buttons). */
  action?: { href: string; label: string } | null;
  children?: ReactNode;
};

const MEDIA_SIZE = 250;

/**
 * Full-page status message (not found, pending approval, no access) with an
 * animation or illustration, heading, text and an optional link button.
 * Contains no server-only code, so it works in Server and Client Components.
 */
export default function StatusPage({
  title,
  description,
  lottieSrc,
  imageSrc,
  mediaLabel,
  action = { href: '/', label: 'Tillbaka till startsidan' },
  children,
}: StatusPageProps) {
  const isDecorative = !mediaLabel;

  return (
    <main
      className="flex min-h-screen items-center justify-center px-4"
      style={{
        backgroundColor: 'var(--background)',
        color: 'var(--secondary-text)',
      }}
    >
      <div className="flex w-full max-w-2xl flex-col items-center gap-6 text-center">
        {lottieSrc ? (
          // Plays once (WCAG 2.2.2): no endlessly moving content to pause
          <LottieAnimation
            src={lottieSrc}
            width={MEDIA_SIZE}
            height={MEDIA_SIZE}
            loop={false}
            ariaLabel={mediaLabel}
            isDecorative={isDecorative}
          />
        ) : imageSrc ? (
          <Image
            src={imageSrc}
            alt={mediaLabel ?? ''}
            width={MEDIA_SIZE}
            height={MEDIA_SIZE}
            className="h-auto w-full max-w-[250px]"
            priority
          />
        ) : null}

        <h1
          className="text-4xl font-bold tracking-wide"
          style={{
            fontFamily: 'var(--font-heading)',
            color: 'var(--primary-text)',
          }}
        >
          {title}
        </h1>

        <div
          className="max-w-md text-lg leading-8"
          style={{
            fontFamily: 'var(--font-body)',
            color: 'var(--secondary-text)',
          }}
        >
          {description}
        </div>

        {children}

        {action && (
          <Link
            href={action.href}
            className="mt-4 rounded-lg px-6 py-3 text-lg font-semibold transition-all duration-300 hover:opacity-90 focus:outline-2 focus:outline-offset-2"
            style={{
              backgroundColor: 'var(--button-primary-bg)',
              color: 'var(--button-primary-text)',
              fontFamily: 'var(--font-body)',
              outlineColor: 'var(--focus-ring)',
            }}
          >
            {action.label}
          </Link>
        )}
      </div>
    </main>
  );
}
