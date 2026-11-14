/** A minimal iCalendar writer for the subscribable lesson feeds. */
export type IcsEvent = {
  uid: string;
  start: Date;
  minutes: number;
  title: string;
  description?: string;
  url?: string | null;
  cancelled?: boolean;
  updatedAt: Date;
};

/** 2026-11-16T17:00:00.000Z as 20261116T170000Z. */
function stamp(date: Date): string {
  const iso = date.toISOString();
  return iso.slice(0, 4) + iso.slice(5, 7) + iso.slice(8, 13) + iso.slice(14, 16) + iso.slice(17, 19) + "Z";
}

const NEEDS_ESCAPE = /[\\;,\n]/;

function escape(text: string): string {
  if (!NEEDS_ESCAPE.test(text)) return text;
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 octets must be folded with CRLF + space. */
const encoder = new TextEncoder();
const NOT_ASCII = /[^\x00-\x7f]/;

function fold(line: string): string {
  // Nearly every line is short and plain ASCII: one byte per character, nothing to measure.
  // A calendar app fetches a feed about once an hour, so this runs often and must stay cheap.
  if (line.length <= 75 && !NOT_ASCII.test(line)) return line;
  if (encoder.encode(line).length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

export function buildCalendar(name: string, events: IcsEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TutorApp//Lessons//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(name)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const event of events) {
    const end = new Date(event.start.getTime() + event.minutes * 60_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.uid}@tutorapp`,
      `DTSTAMP:${stamp(event.updatedAt)}`,
      `LAST-MODIFIED:${stamp(event.updatedAt)}`,
      `DTSTART:${stamp(event.start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escape(event.title)}`,
      `STATUS:${event.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    );
    if (event.description) lines.push(`DESCRIPTION:${escape(event.description)}`);
    if (event.url) lines.push(`URL:${event.url}`, `LOCATION:${escape(event.url)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
