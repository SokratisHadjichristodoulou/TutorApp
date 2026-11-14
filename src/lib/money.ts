/** Money is stored in minor units (cents) and shown in the tutor's currency. */
export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** "45", "45.5" or "45,50" -> 4550. Returns null when it is not a sensible amount. */
export function parseMoney(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

/** 4550 -> "45.50", for putting an amount back into an input. */
export function moneyInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2).replace(/\.00$/, "");
}

export function lessonPrice(rateCents: number, minutes: number): number {
  return Math.round((rateCents * minutes) / 60);
}

export const CURRENCIES = [
  ["EUR", "Euro (€)"],
  ["GBP", "British pound (£)"],
  ["USD", "US dollar ($)"],
  ["CHF", "Swiss franc (CHF)"],
  ["SEK", "Swedish krona (kr)"],
  ["NOK", "Norwegian krone (kr)"],
  ["DKK", "Danish krone (kr)"],
  ["PLN", "Polish złoty (zł)"],
  ["CAD", "Canadian dollar (CA$)"],
  ["AUD", "Australian dollar (A$)"],
  ["AED", "UAE dirham (AED)"],
  ["INR", "Indian rupee (₹)"],
] as const;
