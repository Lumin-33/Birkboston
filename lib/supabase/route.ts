// lib/supabase/route.ts
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import type { Database } from "@/types/supabase.types";

export function getRouteSupabaseClient() {
  // ✅ Next 14 : cookies() est sync
  return createRouteHandlerClient<Database>({
    cookies,
  });
}
