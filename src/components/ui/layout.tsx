import clsx from "clsx";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 lg:mb-9">
      <div className="min-w-0">
        <h1 className="text-display font-bold text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-ink-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/**
 * A white card under its section title. The title sits on the ground above the card, so the card
 * holds only the work; sections sit side by side, and cards are never nested.
 */
export function Panel({
  title,
  action,
  children,
  className,
  flush,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={clsx("flex flex-col gap-2.5", className)}>
      {title ? (
        <div className="flex min-h-9 items-center justify-between gap-3">
          <h2 className="text-lead font-[650] text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {/* Flush cards hold rows: clip them so a row's hover fill follows the rounded corners. */}
      <div className={clsx("card", flush ? "overflow-clip py-1" : "p-4 sm:p-5")}>{children}</div>
    </section>
  );
}

export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("flex flex-col items-start gap-1 px-4 py-8 sm:px-5", className)}>
      <p className="font-semibold text-ink">{title}</p>
      {children ? <p className="max-w-[52ch] text-ink-2">{children}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={clsx("skeleton", className)} />;
}

export function PageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <div className="mb-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      </div>
      <div className="card py-1">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="sep flex items-center gap-4 px-5 py-3 [--sep-inset:5.25rem]">
            <Skeleton className="h-13 w-12 shrink-0 rounded-control" />
            <div className="flex-1">
              <Skeleton className="h-4 w-40 max-w-full" />
              <Skeleton className="mt-2 h-3 w-64 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
