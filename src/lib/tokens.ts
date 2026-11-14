import { randomBytes } from "node:crypto";

/** 192 bits of randomness, URL-safe. Used for family links and calendar feeds. */
export function newToken(): string {
  return randomBytes(24).toString("base64url");
}
