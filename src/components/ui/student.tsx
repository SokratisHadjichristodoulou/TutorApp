import clsx from "clsx";
import { Users } from "lucide-react";
import type { CSSProperties } from "react";
import { hueAngle, initials } from "@/lib/hues";

export function hueStyle(hue: number): CSSProperties {
  return { "--hue": hueAngle(hue) } as CSSProperties;
}

/** The small colour dot that follows a student everywhere. */
export function StudentDot({ hue, className }: { hue: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      style={hueStyle(hue)}
      className={clsx("hue-dot inline-block size-2.5 shrink-0 rounded-full", className)}
    />
  );
}

export function StudentAvatar({
  name,
  hue,
  size = "md",
  className,
}: {
  name: string;
  hue: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={hueStyle(hue)}
      className={clsx(
        "hue-soft inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        size === "sm" && "size-8 text-meta",
        size === "md" && "size-10 text-body",
        size === "lg" && "size-14 text-title",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** A group's mark beside its name, where a student has their dot. */
export function GroupMark({ hue, className }: { hue: number; className?: string }) {
  return (
    <Users aria-hidden="true" style={hueStyle(hue)} className={clsx("hue-ink size-4 shrink-0", className)} />
  );
}

/** A group's avatar: a rounded square, so it is never mistaken for a student's round one. */
export function GroupAvatar({
  hue,
  size = "md",
  className,
}: {
  hue: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={hueStyle(hue)}
      className={clsx(
        "hue-soft inline-flex shrink-0 items-center justify-center rounded-control",
        size === "sm" && "size-8",
        size === "md" && "size-10",
        size === "lg" && "size-14",
        className,
      )}
    >
      <Users className={size === "lg" ? "size-7" : size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
