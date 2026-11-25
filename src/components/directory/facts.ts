import { formatWords, priceFrom } from "@/lib/directory";
import { formatMoney } from "@/lib/money";
import { fmtMinutes, zoneCity } from "@/lib/time";

/** One course in a few words: "GCSE · One to one · 1 h · €40.00 a lesson". */
export function courseFacts(
  course: { level: string | null; format: string; minutes: number | null; priceCents: number | null },
  currency: string,
): string {
  return [
    course.level,
    formatWords(course.format),
    course.minutes ? fmtMinutes(course.minutes) : null,
    course.priceCents === null ? null : `${formatMoney(course.priceCents, currency)} a lesson`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Where a tutor teaches: "Online · In person in Nicosia". */
export function whereWords(tutor: { online: boolean; inPerson: boolean; city: string | null }): string {
  return [tutor.online ? "Online" : null, tutor.inPerson ? (tutor.city ? `In person in ${tutor.city}` : "In person") : null]
    .filter(Boolean)
    .join(" · ");
}

/** "From €40.00 a lesson", or null when no course states a price. */
export function fromPrice(courses: { priceCents: number | null }[], currency: string): string | null {
  const lowest = priceFrom(courses);
  return lowest === null ? null : `From ${formatMoney(lowest, currency)} a lesson`;
}

/** "Nicosia time": the zone a tutor's lesson times are in. */
export const zoneWords = (timezone: string): string => `${zoneCity(timezone)} time`;
