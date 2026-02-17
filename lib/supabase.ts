import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabaseBrowser = createSupabaseClient(supabaseUrl, supabaseAnonKey);

export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseServiceKey);
}

export async function getOrCreateCategoryBySlug(slug: string, name: string, label: string) {
  const supabase = createClient();
  const { data: existing } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', slug)
    .single();

  if (existing) return existing.id;

  const { data: inserted, error } = await supabase
    .from('categories')
    .insert({ slug, name, label })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted.id;
}