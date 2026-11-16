/** Only http(s) links are ever stored or rendered as links. Adds https:// when it is missing. */
export function safeHttpUrl(input: string | null | undefined): string | null {
  const value = input?.trim();
  if (!value || /\s/.test(value)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** A student's page in the tutor's workspace, optionally opened on one of its tabs. */
export function studentHref(id: string, tab?: "lessons" | "materials" | "payments" | "details"): string {
  return `/student?id=${id}${tab ? `&tab=${tab}` : ""}`;
}

/** A group's page in the tutor's workspace. */
export function groupHref(id: string): string {
  return `/group?id=${id}`;
}
