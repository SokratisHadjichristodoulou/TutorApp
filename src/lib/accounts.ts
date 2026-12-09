import type { AccountKind } from "@/lib/supabase/types";
import { isToken } from "@/lib/tokens";

export type { AccountKind } from "@/lib/supabase/types";

/** The kinds someone can choose at sign-up, in the order the form offers them. */
export const ACCOUNT_KINDS: { kind: AccountKind; label: string; hint: string }[] = [
  { kind: "tutor", label: "I'm a tutor", hint: "Keep your students, lessons and payments in one place." },
  { kind: "parent", label: "I'm a parent", hint: "See your children's lessons and what you owe, from every tutor." },
  { kind: "student", label: "I'm a student", hint: "Your lessons, homework and materials, from every tutor." },
];

/** A kind from a form or from user metadata. Anything else is a tutor: every account was, before. */
export function readKind(value: unknown): AccountKind {
  return value === "parent" || value === "student" ? value : "tutor";
}

/** Where each kind of account starts after signing in. */
export function homeOf(kind: AccountKind): "/today" | "/home" {
  return kind === "tutor" ? "/today" : "/home";
}

/**
 * A tutor's invite to come back to after signing in or up: a student link (/s/<link>) or a parent
 * link (/p/<link>), and the kind of account it is for. Anything else is ignored, so the address
 * can never send someone off this site.
 */
export function inviteNext(value: unknown): { path: string; kind: "student" | "parent" } | null {
  if (typeof value !== "string") return null;
  const match = /^\/(s|p)\/([^/?#]+)$/.exec(value);
  if (!match || !isToken(match[2])) return null;
  return { path: value, kind: match[1] === "s" ? "student" : "parent" };
}
