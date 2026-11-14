import "server-only";
import { headers } from "next/headers";

/** The public origin of this deployment, for links that leave the app (student and parent pages, emails). */
export async function appOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Only allow redirects to paths on this site ("/today"), never "//evil.com". */
export function safeNext(next: string | string[] | undefined | null, fallback = "/today") {
  const value = Array.isArray(next) ? next[0] : next;
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}

export { safeHttpUrl } from "./links";
