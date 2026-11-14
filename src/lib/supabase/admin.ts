import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseServiceRoleKey, supabaseUrl } from "@/lib/env";
import type { Database } from "./types";

/**
 * Service-role client: bypasses RLS. Server-only. Used where there is no
 * signed-in tutor to act as (student and parent pages, calendar feeds, student uploads) and
 * to sign storage URLs. Every caller must check the secret in the link first
 * and scope its queries to that one student. Never import this from a client
 * component.
 */
export function createAdminClient() {
  return createClient<Database>(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
