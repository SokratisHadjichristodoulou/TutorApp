/** The public origin of this deployment, for links that leave the app (student and parent pages, emails). */
export function appOrigin(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  return window.location.origin;
}

/** Only allow redirects to paths on this site ("/today"), never "//evil.com". */
export function safeNext(next: string | string[] | undefined | null, fallback = "/today") {
  const value = Array.isArray(next) ? next[0] : next;
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}

export { safeHttpUrl } from "./links";
