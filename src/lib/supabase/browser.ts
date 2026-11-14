import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import type { Database } from "./types";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/**
 * The Supabase client of this browser tab, acting as the signed-in tutor: row level security
 * decides what it can read and write. Only call it from effects and event handlers, never while
 * rendering (pages are prerendered at build time, where there is no browser).
 */
export function createClient() {
  client ??= createBrowserClient<Database>(supabaseUrl(), supabaseAnonKey());
  return client;
}
