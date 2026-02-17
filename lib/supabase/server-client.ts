// lib/supabase/server-client.ts
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

/** Client recommandé côté RSC / route handlers (avec cookies). */
export function getSupabaseClient(): SupabaseClient<Database> {
  return createServerComponentClient<Database>({ cookies });
}

/** Alias rétro-compat (ancien nom). */
export function getServerSupabaseClient(): SupabaseClient<Database> {
  return getSupabaseClient();
}

/** ✅ Alias compatible avec tous les anciens imports/usages */
export function createClient(..._args: any[]): SupabaseClient<Database> {
  // On ignore url/key/etc. -> on reconstruit depuis les cookies Next
  return getSupabaseClient();
}

export { createServerComponentClient };
