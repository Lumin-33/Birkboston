// lib/meta/auth.ts
import { createClient } from '@supabase/supabase-js';

export async function verifyMetaAdmin(userId: string): Promise<boolean> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from('users')
    .select('is_global_admin')
    .eq('id', userId)
    .single();

  return data?.is_global_admin === true;
}