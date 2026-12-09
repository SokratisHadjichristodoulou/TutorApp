/**
 * Two rings that share a space: a tutor and a student, one to one. The space they share is left
 * open. Chosen by the owner on 9 Dec 2026 (idea F1 on the design canvas). One colour only: in
 * two inks, two overlapping discs would read like a card network's logo.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="6 6 52 52" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M7 32a17 17 0 1 0 34 0a17 17 0 1 0-34 0ZM23 32a17 17 0 1 0 34 0a17 17 0 1 0-34 0Z"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="inline-flex items-center gap-2.5 font-bold tracking-[-0.01em]">
        <LogoMark className="size-7 text-primary" />
        TutorApp
      </span>
    </span>
  );
}
