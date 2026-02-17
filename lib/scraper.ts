import * as cheerio from 'cheerio';

export async function parseProductFromHtml(html: string) {
  const $ = cheerio.load(html);

  const name =
    $('h1[data-testid="product_title"]').first().text().trim() ||
    $('h1[itemprop="name"]').first().text().trim() ||
    $('meta[property="og:title"]').attr('content') ||
    $('title').text().trim() ||
    'Produit sans nom';

  const subtitle = $('#pdp_product_subtitle').first().text().trim();

  const description =
    $('.css-38lglc').first().text().trim() ||
    $('[data-testid="product-description-container"]').first().text().trim() ||
    $('#accordion-description .accordion-content').first().text().trim() ||
    $('meta[name="description"]').attr('content') ||
    '';

  let priceText =
    $('[data-testid="currentPrice-container"]').first().text().trim() ||
    $('[data-qa="product-price"]').first().text().trim() ||
    $('.product-price-value').first().text().trim();

  if (!priceText) {
    const jsonLd = $('script[type="application/ld+json"]').html();
    if (jsonLd) {
      try {
        const parsed = JSON.parse(jsonLd);
        if (parsed?.offers?.price) priceText = parsed.offers.price.toString();
        else if (Array.isArray(parsed)) {
          const product = parsed.find(p => p['@type'] === 'Product');
          if (product?.offers?.price) priceText = product.offers.price.toString();
        }
      } catch (_) { }
    }
  }

  const priceSanitized = (priceText || '').replace(/[^\d,\.]/g, '').replace(',', '.');
  const price = parseFloat(priceSanitized) || 0;

  // Images
  const images: string[] = [];
  $('img[data-testid^="Thumbnail-Img-"]').each((_, el) => {
    const src = $(el).attr('src');
    if (src) {
      // Robust replacement for Nike transformations
      const highRes = src.replace(/\/t_[^/]+/, '/t_web_pdp_1728_v1');
      images.push(highRes);
    }
  });

  const heroImage = $('img[data-testid="HeroImg"]').attr('src');
  if (heroImage) {
    const heroHighRes = heroImage.replace(/\/t_[^/]+/, '/t_web_pdp_1728_v1');
    if (!images.includes(heroHighRes)) images.unshift(heroHighRes);
  }

  const image_url = images[0] || $('meta[property="og:image"]').attr('content') || '';

  // Variants (Colors)
  const colorVariants: any[] = [];
  $('[data-testid="colorway-picker-container"] img').each((_, el) => {
    const name = $(el).attr('alt');
    const img = $(el).attr('src');
    if (name && img) colorVariants.push({ name, image: img });
  });

  // Reviews
  const starsText = $('[data-testid="reviews-title-rating"]').attr('aria-label') || '';
  const starsMatch = starsText.match(/(\d+[.,]?\d*)/);
  const stars = starsMatch ? parseFloat(starsMatch[0].replace(',', '.')) : 0;

  const reviewCountText = $('#pdp-info-accordions__reviews-accordion h4').first().text().trim() || '';
  const reviewCountMatch = reviewCountText.match(/\((\d+)\)/);
  const review_count = reviewCountMatch ? parseInt(reviewCountMatch[1], 10) : 0;

  return {
    name,
    subtitle,
    description,
    price,
    image_url,
    images,
    colors: colorVariants,
    stars,
    review_count
  };
}
