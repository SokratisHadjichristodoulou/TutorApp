import "server-only";
import { headers } from "next/headers";

/** The public origin of this deployment, for links that leave the app (family pages, feeds). */
export async function appOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return configured ?? "http://localhost:3000";
}

export { safeHttpUrl } from "./links";
