import * as cheerio from "cheerio";
import fs from "fs/promises";

// Test l'existence d'une image par requête HEAD
async function imageExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function scrapeProductDetails(url: string) {
  const apiKey = process.env.ZENROWS_API_KEY;
  if (!apiKey) throw new Error("ZENROWS_API_KEY non défini dans .env");

  const cleanUrl = url.split('?')[0];
  const zenUrl = `https://api.zenrows.com/v1/?apikey=${apiKey}&url=${encodeURIComponent(cleanUrl)}&premium_proxy=true&js_render=true`;

  const res = await fetch(zenUrl);
  if (!res.ok) {
    console.error(`ZenRows request failed: ${res.status}`);
    return null;
  }

  const html = await res.text();
  await fs.mkdir('logs/debug', { recursive: true });
  await fs.writeFile(`logs/debug/zen-${cleanUrl.split('/').pop()}.html`, html, 'utf-8');
  const $ = cheerio.load(html);

  let name = $("h1[itemprop='name']").first().text().trim() || $('meta[property="og:title"]').attr('content')?.trim() || "";
 // 1. Essaye la vraie description du bloc produit
let description =
  $(".pdp_description-content .font-body-text--regular").first().text().trim()
  || $(".pdp_content--middle .font-body-text--regular").first().text().trim() // fallback structure alternative
  || "";

// 2. Si description trop courte ou trop générique, fallback meta (sauf si c'est "Golden Goose")
if (!description || description.length < 20 || description === "Golden Goose") {
  const metaDesc = $('meta[name="description"]').attr('content')?.trim() || "";
  description = (metaDesc && metaDesc !== "Golden Goose") ? metaDesc : description;
}
  let price = 0;
  let old_price = 0;
  let images: string[] = [];
  let image_url: string | null = null;

  // -- Trouver le SKU --
  let sku = "";
  let ogImage = $('meta[property="og:image"]').attr("content");
  if (ogImage && ogImage.includes("/ECOMM/")) {
    const m = ogImage.match(/ECOMM\/([^\/]+)\.jpg/);
    if (m) sku = m[1];
  }
  if (!sku) {
    const match = url.match(/cod-([A-Z0-9\.]+)\.html/);
    if (match) sku = match[1];
  }

  // -- Génère toutes les images valides avec Promise.all --
  if (sku) {
    // Teste jusqu'à 12 images max (modifiable)
    const maxImages = 12;
    const candidateUrls = Array.from({ length: maxImages + 1 }, (_, i) =>
      `https://static2.goldengoose.com/public/Style/ECOMM/${sku}${i === 0 ? "" : "-" + i}.jpg`
    );
    // On lance toutes les requêtes HEAD en parallèle :
    const results = await Promise.all(candidateUrls.map(imageExists));
    images = candidateUrls.filter((_, idx) => results[idx]);
    image_url = images[0] ?? null;
  } else if (ogImage) {
    image_url = ogImage;
    images = [ogImage];
  }

  // -- Prix --
  let jsonLdPrice: number | null = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw.trim());
      const candidates = Array.isArray(parsed) ? parsed : [parsed];
      for (const obj of candidates) {
        if (obj?.offers?.price) {
          jsonLdPrice = parseFloat(obj.offers.price.toString());
          break;
        }
      }
      if (jsonLdPrice !== null) return false;
    } catch { }
  });
  price = jsonLdPrice || price;
  if (!price) {
    const priceAttr = $("span[itemprop='price']").attr("content")?.trim();
    if (priceAttr) price = parseFloat(priceAttr.replace(",", "."));
  }
  old_price = price * 1.1;

  // -- Sizes --
  const sizes = $(".product-size-selector label").map((_, el) => $(el).text().trim()).get();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const color = $(".color-name").first().text().trim() || null;

  if (!name || !price || !slug) {
    console.warn(`⚠️ Produit incomplet : ${url}`);
    return null;
  }

  return {
    name,
    description,
    price,
    imageUrl: image_url,
    images,
    slug,
    old_price,
    sizes,
    color,
    sourceUrl: url,
  };
}