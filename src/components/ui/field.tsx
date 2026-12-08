import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export const controlClass =
  "w-full rounded-control border border-line-strong bg-surface px-3 text-ink placeholder:text-ink-3 hover:border-ink-3 focus-visible:border-focus focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-focus/25 disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-3 aria-[invalid=true]:border-due";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={clsx("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-meta font-semibold text-ink">
        {label}
        {optional ? <span className="font-normal text-ink-3"> (optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-meta text-due">
          {error}
        </p>
      ) : hint ? (
        <p className="text-meta text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(controlClass, "h-11 sm:h-10", className)} {...rest} />;
}

export function Textarea({ className, rows = 3, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={clsx(controlClass, "min-h-20 resize-y py-2.5 leading-[1.375rem]", className)}
      {...rest}
    />
  );
}

/** The platform's own select: the right control on a phone, and fully accessible everywhere. */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={clsx(controlClass, "h-11 cursor-pointer appearance-none pr-9 sm:h-10", className)}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-2"
      />
    </div>
  );
}

/** A row of mutually exclusive choices, drawn as one segmented control. */
export function Segmented<T extends string>({
  name,
  value,
  onChange,
  options,
  label,
}: {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="group/segmented flex rounded-[12px] bg-sunken p-[3px] contrast-more:ring-1 contrast-more:ring-line-strong contrast-more:ring-inset">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            className={clsx(
              // flex-auto: a longer label ("Student missed it") takes the room it needs before
              // any label has to wrap; with flex-1 it wrapped at 390px while its neighbours had space.
              "flex h-9 flex-auto cursor-pointer items-center justify-center rounded-[9px] px-2 text-center text-meta font-semibold text-balance select-none pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1 transition-[background-color,color,box-shadow] duration-150 ease-out group-has-[:focus-visible]/segmented:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus sm:h-8",
              selected ? "bg-surface text-ink shadow-raised" : "text-ink-2 hover:text-ink",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
