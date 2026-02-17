import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseClient } from '@/lib/supabase/server-client'

export async function GET(req: NextRequest) {
  const supabase = await getSupabaseClient()
  const { searchParams } = new URL(req.url)
  const shop_id = searchParams.get('shop_id')
  const limit = Number(searchParams.get('limit') ?? 1)

  if (!shop_id) {
    return NextResponse.json({ error: 'shop_id is required' }, { status: 400 })
  }

  // On récupère les colonnes utiles pour le preview
  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      name,
      price,
      old_price,
      price_flash,
      stock,
      review_count,
      stars,
      promo_badge,
      stock_label,
      colors,           -- JSONB [ { id, swatch }, … ]
      sizes_json,       -- JSONB [ '36', '37', … ]
      bundles,          -- JSONB [ { id, label, price, oldPrice?, badgeLabel?, discountLabel? }, … ]
      default_bundle,   -- text
      image_url,        -- fallback
      images            -- JSONB [url1, url2, …]
    `)
    .eq('shop_id', shop_id)
    .eq('is_active', true)
    .limit(limit)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // On renomme sizes_json en sizes pour plus de clarté côté front
  const payload = (data ?? []).map((p: any) => ({
    ...p,
    sizes: p.sizes_json,
  }))

  return NextResponse.json(payload, { status: 200 })
}
