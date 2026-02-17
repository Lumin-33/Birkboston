// app/api/shop/config/route.ts
import { NextRequest, NextResponse } from 'next/server';
import supabase from '@/lib/supabase/service-client';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const rawHost =
      req.headers.get('x-forwarded-host') ||
      req.headers.get('host') ||
      '';
    const host = rawHost.split(':')[0].toLowerCase().replace(/^www\./, '');

    // 1) Grab a small list of shops
    const { data: shops, error } = await supabase
      .from('shops')
      .select('id, slug, name, theme_config, settings')
      .limit(50);

    if (error) throw error;

    // 2) Pick best match: exact domain in settings.domains → slug in hostname → fallback
    const pick = (shops || []).find((s: any) => {
      const domains = s?.settings?.domains;
      if (!domains) return false;
      if (Array.isArray(domains)) return domains.some((d: string) => host === String(d).toLowerCase());
      if (typeof domains === 'string') return host === domains.toLowerCase();
      return false;
    })
      || (shops || []).find((s: any) => host.includes(String(s?.slug || '').toLowerCase()))
      || (shops || []).find((s: any) => s?.slug === 'freshmode') // sensible fallback for now
      || (shops || [])[0];

    if (!pick) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({
      shop: { id: pick.id, slug: pick.slug, name: pick.name },
      theme_config: pick.theme_config ?? {},
      ui_config: pick.settings?.ui_config ?? {},
      settings: pick.settings ?? {},
    });
  } catch (e) {
    console.error('[shop/config] GET error', e);
    return NextResponse.json({ error: 'server' }, { status: 500 });
  }
}