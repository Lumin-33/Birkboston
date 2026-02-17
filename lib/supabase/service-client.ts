// lib/supabase/service-client.ts
import { createClient } from "@supabase/supabase-js";

// Service role client (server-side only)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

// ✅ on garde le default export existant
export default supabase;

// ✅ on garde aussi cet export existant
export function createAdminClient() {
  return supabase;
}

// ✅ NOUVEL export nommé pour corriger l'import cassé ailleurs
export function createServiceClient() {
  return supabase;
}
