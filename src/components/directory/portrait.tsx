import clsx from "clsx";
import { photoUrl } from "@/lib/directory";
import { initials } from "@/lib/hues";

/**
 * A tutor's picture, or their initials when they have none. Square with a small radius, like the
 * photo on a library card, so it is never mistaken for a student's round colour dot.
 */
export function Portrait({
  name,
  photo,
  size = "md",
  tone = "ground",
  className,
}: {
  name: string;
  /** The file's key in the public profile-photos bucket. */
  photo: string | null;
  size?: "md" | "lg";
  /** "rail": at the head of a public page, a step stronger than in a list. */
  tone?: "ground" | "rail";
  className?: string;
}) {
  const src = photoUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", photo);
  const box = clsx(
    "shrink-0 rounded-control",
    size === "md" ? "size-12 text-body" : "size-20 text-title",
    className,
  );
  if (src) {
    // A small file from the public bucket, already shrunk in the tutor's browser: no optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size === "md" ? 48 : 80} height={size === "md" ? 48 : 80} loading="lazy" className={clsx(box, "bg-sunken object-cover")} />;
  }
  return (
    <span
      aria-hidden="true"
      className={clsx(
        box,
        "inline-flex items-center justify-center font-bold",
        tone === "rail" ? "bg-sunken-2 text-ink-2" : "bg-sunken text-ink-2",
      )}
    >
      {initials(name)}
    </span>
  );
}
