// app/dashboard/shops/[slug]/edit/page.tsx
export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase/server-client';
import type { ReactElement } from 'react';
import ClientShopEdit from '@/components/dashboard/ClientShopEdit';
import type { Database } from '@/types/supabase.types';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface Shop {
  id: string;
  name: string;
  slug: string;
  custom_domain: string;
  payment_provider: string;
  template?: string;
  theme_config: {
    template?: string;
    primaryColor?: string;
    secondaryColor?: string;
    textColor?: string;
    accentColor?: string;
    components?: string[];
  };
  settings: Record<string, any>;
}

interface PageProps {
  // ✅ Next 15 : params est async
  params: Promise<{ slug: string }>;
}

export default async function EditShopPage({
  params,
}: PageProps): Promise<ReactElement> {
  const { slug } = await params;

  // ✅ retype du client pour éviter les 'never'
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  // 🔒 Type exact des colonnes qu'on lit (évite les inférences 'never')
  type ShopPick = {
    id: string;
    name: string;
    slug: string;
    custom_domain: string | null;
    payment_provider: Database['public']['Tables']['shops']['Row']['payment_provider'];
    template: string | null;
    theme_config: Database['public']['Tables']['shops']['Row']['theme_config'] | null;
    settings: Database['public']['Tables']['shops']['Row']['settings'] | null;
  };

  // 🔎 cast local sur .from(... as any) puis cast du résultat -> ShopPick
  const { data, error } = (await supabase
    .from('shops' as any)
    .select('id,name,slug,custom_domain,payment_provider,template,theme_config,settings')
    .eq('slug', slug)
    .maybeSingle()) as { data: ShopPick | null; error: any };

  if (error || !data) {
    return notFound();
  }

  // Normalisation de theme_config avec fallback depuis settings.theme_config
  const themeFromRow = data.theme_config ?? undefined;
  const themeFromSettings =
    (data.settings && (data.settings as any).theme_config) || undefined;

  const theme_config: Shop['theme_config'] = {
    template:
      data.template ??
      (themeFromRow as any)?.template ??
      (themeFromSettings as any)?.template ??
      'minimal',
    primaryColor:
      (themeFromRow as any)?.primaryColor ??
      (themeFromSettings as any)?.primaryColor ??
      (themeFromRow as any)?.colors?.primary ??
      (themeFromSettings as any)?.colors?.primary ??
      '#000000',
    secondaryColor:
      (themeFromRow as any)?.secondaryColor ??
      (themeFromSettings as any)?.secondaryColor ??
      (themeFromRow as any)?.colors?.secondary ??
      (themeFromSettings as any)?.colors?.secondary ??
      '#ffffff',
    textColor:
      (themeFromRow as any)?.textColor ??
      (themeFromSettings as any)?.textColor ??
      (themeFromRow as any)?.colors?.text ??
      (themeFromSettings as any)?.colors?.text ??
      '#ffffff',
    accentColor:
      (themeFromRow as any)?.accentColor ??
      (themeFromSettings as any)?.accentColor ??
      (themeFromRow as any)?.colors?.accent ??
      (themeFromSettings as any)?.colors?.accent ??
      '#d4af37',
    components:
      (themeFromRow as any)?.components ??
      (themeFromSettings as any)?.components ??
      [],
  };

  const shop: Shop = {
    id: data.id,
    name: data.name,
    slug: data.slug,
    custom_domain: data.custom_domain ?? '',
    payment_provider: String(data.payment_provider),
    template: theme_config.template,
    theme_config,
    settings: (data.settings as Record<string, any>) ?? {},
  };

  return <ClientShopEdit shop={shop} />;
}
