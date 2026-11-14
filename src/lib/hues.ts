/**
 * Each student keeps one colour everywhere they appear, like the dot on a library spine.
 * Values are OKLCH hue angles; lightness and chroma are fixed in CSS so every dot has equal weight.
 * Reds are left out on purpose: red ink means "money due" and nothing else.
 */
export const STUDENT_HUES = [62, 105, 195, 238, 290, 335] as const;

export function hueAngle(index: number): number {
  return STUDENT_HUES[((index % STUDENT_HUES.length) + STUDENT_HUES.length) % STUDENT_HUES.length];
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}
