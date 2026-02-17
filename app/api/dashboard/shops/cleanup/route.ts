// app/api/dashboard/shops/cleanup/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase/server-client';
import type { Database } from '@/types/supabase.types';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function DELETE(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  try {
    // Vérifier l'auth
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();
    
    if (userErr || !user?.id) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug');
    const customDomain = searchParams.get('custom_domain');

    if (!slug && !customDomain) {
      return NextResponse.json(
        { error: 'Paramètre slug ou custom_domain requis' },
        { status: 400 }
      );
    }

    // Supprimer la boutique
    let query = supabase.from('shops' as any).delete();
    
    if (slug) {
      query = query.eq('slug', slug);
    } else if (customDomain) {
      query = query.eq('custom_domain', customDomain);
    }

    const { error: deleteErr } = await query;

    if (deleteErr) {
      console.error('❌ Erreur suppression boutique:', deleteErr);
      return NextResponse.json({ error: deleteErr.message }, { status: 500 });
    }

    console.log('✅ Boutique supprimée:', { slug, customDomain });

    return NextResponse.json({ 
      success: true,
      message: 'Boutique supprimée avec succès'
    });
  } catch (err: any) {
    console.error('❌ Erreur générale cleanup:', err);
    return NextResponse.json(
      { error: err?.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
