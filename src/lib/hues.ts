/**
 * Each student keeps one colour everywhere they appear, like the dot on a library spine.
 * Values are OKLCH hue angles; lightness and chroma are fixed in CSS so every dot has equal weight.
 * Reds are left out on purpose: red ink means something went wrong (money due, a missed lesson).
 */
export const STUDENT_HUES = [62, 105, 195, 238, 290, 335] as const;

export function hueAngle(index: number): number {
  return STUDENT_HUES[((index % STUDENT_HUES.length) + STUDENT_HUES.length) % STUDENT_HUES.length];
}

/** The first letter or digit of a word, with any accents that belong to it. */
function firstLetter(word: string): string {
  return word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0] ?? "";
}

/** The first whole character as a person sees it: an emoji with its skin tone, a flag. */
function firstCharacter(word: string): string {
  if (typeof Intl.Segmenter === "function") {
    for (const part of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word)) {
      return part.segment;
    }
  }
  return Array.from(word)[0] ?? "";
}

const NAME_SUFFIX = /^(jr|sr|ii|iii|iv)\.?,?$/i;

/**
 * First and last name initials. Only words that are words count: "&", an emoji or a trailing
 * "III" would otherwise give "S&", half an emoji, or "CI" for Christopher Montgomery III.
 */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const named = words.filter((word) => firstLetter(word) !== "");
  while (named.length > 1 && NAME_SUFFIX.test(named[named.length - 1])) named.pop();
  // A name made only of emoji or symbols still gets its first character, whole.
  if (named.length === 0) return firstCharacter(words[0]) || "?";
  const first = firstLetter(named[0]);
  const last = named.length > 1 ? firstLetter(named[named.length - 1]) : "";
  return (first + last).toUpperCase();
}
