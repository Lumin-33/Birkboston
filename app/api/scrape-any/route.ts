import "dotenv/config";
import { NextRequest, NextResponse } from 'next/server';
import { createClient, getOrCreateCategoryBySlug } from '@/lib/supabase';
import { parseProductFromHtml } from '@/lib/scraper';
import slugify from 'slugify';

const supabase = createClient();

export async function POST(req: NextRequest) {
  try {
    const { url, shop_id, category_slug, category_name, category_label } = await req.json();
    const zenrowsKey = process.env.ZENROWS_API_KEY;

    if (!url || !shop_id || !zenrowsKey || !category_slug || !category_name) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    const zenrowsUrl = `https://api.zenrows.com/v1/?apikey=${zenrowsKey}&url=${encodeURIComponent(url)}&js_render=true`;
    const zenResponse = await fetch(zenrowsUrl);

    if (!zenResponse.ok) {
      const errorText = await zenResponse.text();
      return NextResponse.json({ error: 'ZenRows request failed', details: errorText }, { status: zenResponse.status });
    }

    const html = await zenResponse.text();
    const scraped = await parseProductFromHtml(html);
    const { name: rawName, description, price, image_url, images, colors, stars, review_count, subtitle } = scraped;

    const name = rawName || "Produit sans nom";
    const fullDescription = subtitle ? `${subtitle}\n\n${description}` : description;
    const slug = slugify(name, { lower: true, strict: true });
    const old_price = price > 0 ? price * 1.3 : 0; // Better mockup for old price

    const category_id = await getOrCreateCategoryBySlug(category_slug, category_name, category_label);

    const { data: productInserted, error: productError } = await supabase
      .from('products')
      .insert({
        name,
        description: fullDescription,
        price,
        old_price,
        shop_id,
        image_url,
        images: images || [],
        colors: colors || [],
        stars: stars || 0,
        review_count: review_count || 0,
        slug,
        stock: 50,
        category_id,
        is_active: true
      })
      .select()
      .single();

    if (productError) {
      return NextResponse.json({ error: productError.message }, { status: 500 });
    }

    // Optional: Log internal media assets (one or many)
    if (image_url) {
      await supabase.from('media_assets').insert({
        shop_id,
        name: `${name} Main`,
        url: image_url,
        type: 'image/jpeg',
        size: 0
      });
    }

    return NextResponse.json({ product: productInserted });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Unexpected error during scraping', details: err.message },
      { status: 500 }
    );
  }
}
