import { TZDate } from "@date-fns/tz";

/**
 * Lessons are stored as UTC instants and shown in the tutor's time zone.
 * A "day" is always a calendar day string, "2026-11-14", in that zone.
 */
export const LOCALE = "en-GB";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export function zonedToUtc(day: string, time: string, tz: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, hh, mm, 0, tz).getTime());
}

function zonedParts(date: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { y: get("year"), m: get("month"), d: get("day"), hh: get("hour"), mm: get("minute") };
}

export function dayKey(date: Date, tz: string): string {
  const p = zonedParts(date, tz);
  return `${p.y}-${p.m}-${p.d}`;
}

export function timeKey(date: Date, tz: string): string {
  const p = zonedParts(date, tz);
  return `${p.hh}:${p.mm}`;
}

/** Minutes since midnight in the zone. */
export function minutesOfDay(date: Date, tz: string): number {
  const p = zonedParts(date, tz);
  return Number(p.hh) * 60 + Number(p.mm);
}

function dayToUtcNoon(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function addDays(day: string, n: number): string {
  const date = dayToUtcNoon(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/** The first day of the month `n` months after the month of `day`: addMonth("2026-11-16", 1) is "2026-12-01". */
export function addMonth(day: string, n: number): string {
  const [y, m] = day.split("-").map(Number);
  const index = y * 12 + (m - 1) + n;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}-01`;
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(day: string): number {
  return (dayToUtcNoon(day).getUTCDay() + 6) % 7;
}

export function weekStart(day: string): string {
  return addDays(day, -weekdayIndex(day));
}

export function isValidDay(day: unknown): day is string {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(dayToUtcNoon(day).getTime());
}

/** The UTC instants that bound a calendar day in the zone: [start, startOfNextDay). */
export function dayBounds(day: string, tz: string): [Date, Date] {
  return [zonedToUtc(day, "00:00", tz), zonedToUtc(addDays(day, 1), "00:00", tz)];
}

export type Stamp = { day: string; month: string; weekday: string; year: string; time: string };

/** The pieces of a date stamp: 14 / NOV / SAT / 2026 / 17:30. */
export function stampParts(date: Date, tz: string): Stamp {
  const key = dayKey(date, tz);
  const [y, m, d] = key.split("-");
  return {
    day: String(Number(d)),
    month: MONTHS[Number(m) - 1],
    weekday: WEEKDAYS[weekdayIndex(key)],
    year: y,
    time: timeKey(date, tz),
  };
}

export function fmtTime(date: Date, tz: string): string {
  return timeKey(date, tz);
}

export function fmtTimeRange(start: Date, minutes: number, tz: string): string {
  return `${timeKey(start, tz)} – ${timeKey(new Date(start.getTime() + minutes * 60_000), tz)}`;
}

/** "Saturday 14 November" (adds the year when it is not the current one). */
export function fmtDayLong(day: string, today?: string): string {
  const sameYear = !today || today.slice(0, 4) === day.slice(0, 4);
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(dayToUtcNoon(day));
}

/** "Sat 14 Nov" (adds the year when it is not the current one). */
export function fmtDayShort(day: string, today?: string): string {
  const sameYear = !today || today.slice(0, 4) === day.slice(0, 4);
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(dayToUtcNoon(day));
}

/**
 * "14 Nov" (adds the year when it is not the current one). For columns of dates, where the
 * weekday is noise. Stripping the weekday off `fmtDayShort` does not work: with a year the
 * format gains a comma ("Sat, 14 Nov 2025").
 */
export function fmtDate(day: string, today?: string): string {
  const sameYear = !today || today.slice(0, 4) === day.slice(0, 4);
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(dayToUtcNoon(day));
}

/** "Today", "Tomorrow", "Yesterday", otherwise "Sat 14 Nov". */
export function fmtDayRelative(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  if (day === addDays(today, -1)) return "Yesterday";
  return fmtDayShort(day, today);
}

export function fmtMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "in 25 min", "in 3 h", "starts now", "started 10 min ago". Null when more than a day away. */
export function fmtCountdown(start: Date, minutes: number, now: Date): string | null {
  const diff = Math.round((start.getTime() - now.getTime()) / 60_000);
  if (diff > 24 * 60) return null;
  if (diff > 90) return `in ${Math.round(diff / 60)} h`;
  if (diff > 1) return `in ${diff} min`;
  if (diff >= -1) return "starting now";
  if (-diff < minutes) return `started ${-diff} min ago`;
  return null;
}

/** A short list of common zones for the settings picker; the tutor's own zone is always added. */
export const COMMON_TIMEZONES = [
  "Europe/London",
  "Europe/Dublin",
  "Europe/Lisbon",
  "Europe/Amsterdam",
  "Europe/Brussels",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Zurich",
  "Europe/Vienna",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Europe/Athens",
  "Asia/Nicosia",
  "Europe/Helsinki",
  "Europe/Istanbul",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Sao_Paulo",
  "Africa/Johannesburg",
  "UTC",
];

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "Europe/Amsterdam" -> "Amsterdam". */
export function zoneCity(tz: string): string {
  return (tz.split("/").pop() ?? tz).replace(/_/g, " ");
}
