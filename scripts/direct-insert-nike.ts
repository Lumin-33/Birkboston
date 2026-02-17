import "dotenv/config";
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import slugify from 'slugify';

// Configuration Supabase (Service Role for bypass RLS)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const html = `[HTML_PLACEHOLDER]`;

async function run() {
    console.log("Starting local extraction and insertion...");
    const $ = cheerio.load(html);

    // 1. Basic Info
    const name = $('h1[data-testid="product_title"]').text().trim() || "Nike Mind 001";
    const subtitle = $('#pdp_product_subtitle').text().trim();
    const description = $('#hidden-product-details p').map((i, el) => $(el).text()).get().join('\n\n') || "Description indisponible";
    const priceText = $('[data-testid="currentPrice-container"]').first().text().trim();
    const price = parseFloat(priceText.replace(/[^\d,\.]/g, '').replace(',', '.')) || 89.99;
    const slug = slugify(name, { lower: true, strict: true });

    // 2. Images
    const images: string[] = [];
    $('img[data-testid^="Thumbnail-Img-"]').each((_, el) => {
        const src = $(el).attr('src');
        if (src) images.push(src.replace('t_default', 't_web_pdp_1728_v1'));
    });
    const heroImg = $('img[data-testid="HeroImg"]').attr('src');
    if (heroImg && !images.includes(heroImg)) images.unshift(heroImg);
    const image_url = images[0] || "";

    // 3. Variants (Colors)
    const colors: any[] = [];
    $('[data-testid="colorway-picker-container"] a').each((_, el) => {
        const img = $(el).find('img');
        const colorName = img.attr('alt');
        const colorImg = img.attr('src');
        if (colorName) {
            colors.push({
                name: colorName,
                image: colorImg,
                is_active: $(el).attr('aria-disabled') !== 'true'
            });
        }
    });

    // 4. Sizes (Extract from technical text if available, or mockup)
    const sizes = ["40", "41", "42", "43", "44", "45"];

    // 5. Reviews
    const starsText = $('[data-testid="reviews-title-rating"]').attr('aria-label') || "";
    const starsMatch = starsText.match(/(\d+[.,]?\d*)/);
    const stars = starsMatch ? parseFloat(starsMatch[0].replace(',', '.')) : 4.1;
    const reviewCount = parseInt($('.tt-c-reviews-list__heading').text().match(/\d+$/)?.[0] || "53");

    const payload = {
        name,
        description: subtitle ? `${subtitle}\n\n${description}` : description,
        price,
        old_price: price * 1.3,
        shop_id: "freshmode",
        image_url,
        images,
        colors,
        sizes_json: sizes,
        stars,
        review_count: reviewCount,
        slug,
        stock: 50,
        is_active: true,
        category_id: null // To be updated manually or by code if needed
    };

    console.log("Extracted Data:", JSON.stringify(payload, null, 2));

    const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select()
        .single();

    if (error) {
        console.error("Error inserting product:", error.message);
    } else {
        console.log("Success! Product inserted with ID:", data.id);
    }
}

run();
