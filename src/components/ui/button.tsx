import clsx from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "join";
type Size = "md" | "sm" | "lg";

const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold select-none transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

// Under a finger, a control that looks smaller than 44px still answers to a 44px-tall touch.
const touchTall =
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1";

const sizes: Record<Size, string> = {
  sm: `h-9 px-3 text-meta ${touchTall}`,
  md: "h-11 px-4 text-body sm:h-10",
  lg: "h-12 px-5 text-lead",
};

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  // A soft fill, no outline: secondary actions sit quietly next to the one green button.
  secondary:
    "bg-sunken text-ink hover:bg-sunken-2 contrast-more:ring-1 contrast-more:ring-line-strong contrast-more:ring-inset",
  ghost: "text-ink-2 hover:bg-sunken hover:text-ink",
  danger: "bg-due-solid text-white hover:bg-due",
  join: "bg-upcoming text-white hover:bg-[oklch(0.39_0.14_262)]",
};

export function buttonClass(opts: { variant?: Variant; size?: Size; className?: string } = {}) {
  return clsx(base, sizes[opts.size ?? "md"], variants[opts.variant ?? "primary"], opts.className);
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={clsx("size-4 animate-spin [animation-duration:600ms]", className)}
    >
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant,
  size,
  loading,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

/** A square button that holds only an icon. `label` is what a screen reader hears. */
export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control text-ink-2 transition-[scale,background-color,color] duration-150 ease-out hover:bg-sunken hover:text-ink active:scale-[0.95] disabled:pointer-events-none disabled:opacity-50 sm:size-9",
        // 36px on a wide screen; a touch tablet still gets a 44px target.
        "sm:pointer-coarse:relative sm:pointer-coarse:after:absolute sm:pointer-coarse:after:-inset-1",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
