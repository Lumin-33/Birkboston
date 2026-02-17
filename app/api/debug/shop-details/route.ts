// app/api/debug/shop-details/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase/server-client';
import type { Database } from '@/types/supabase.types';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function GET(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');

  if (!slug) {
    return NextResponse.json(
      { error: 'Paramètre slug requis' },
      { status: 400 }
    );
  }

  try {
    const { data: shop, error } = await supabase
      .from('shops' as any)
      .select('*')
      .eq('slug', slug)
      .single() as { data: any; error: any };

    if (error || !shop) {
      return NextResponse.json(
        { error: 'Boutique introuvable', details: error },
        { status: 404 }
      );
    }

    // Formater pour affichage
    return NextResponse.json({
      shop_id: shop.id,
      name: shop.name,
      slug: shop.slug,
      custom_domain: shop.custom_domain,
      template: shop.template,
      
      // GitHub
      github: {
        repo_full_name: shop.github_repo_full_name,
        repo_url: shop.github_repo_url,
        status: shop.github_repo_url ? '✅ Créé' : '❌ Non créé'
      },
      
      // Vercel
      vercel: {
        project_id: shop.vercel_project_id,
        project_name: shop.vercel_project_name,
        prod_url: shop.vercel_prod_url,
        team_id: shop.vercel_team_id,
        deployment_status: shop.deployment_status,
        status: shop.vercel_project_id ? '✅ Créé' : '❌ Non créé'
      },
      
      // Logs
      deployment_logs: shop.deployment_logs,
      
      created_at: shop.created_at,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
