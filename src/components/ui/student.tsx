import clsx from "clsx";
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
