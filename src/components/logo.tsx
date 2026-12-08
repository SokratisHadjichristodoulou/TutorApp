/** A date stamp with a tick: the lesson is logged. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect x="2.25" y="2.25" width="23.5" height="23.5" rx="5.5" stroke="currentColor" strokeWidth="2.5" />
      <path d="M8.5 14.6l3.7 3.7 7.5-8.3" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="inline-flex items-center gap-2.5 font-bold tracking-[-0.01em]">
        <LogoMark className="size-6 text-primary" />
        TutorApp
      </span>
    </span>
  );
}
