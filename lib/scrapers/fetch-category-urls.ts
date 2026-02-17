import axios from 'axios';
import * as cheerio from 'cheerio';

export async function fetchCategoryUrls(): Promise<string[]> {
  const zenrowsKey = process.env.ZENROWS_API_KEY!;
  const baseUrl = 'https://www.goldengoose.com/fr/fr/';
  const zenrowsUrl = 'https://api.zenrows.com/v1/';

  if (!zenrowsKey) throw new Error("❌ ZENROWS_API_KEY manquant dans .env");

  try {
    const res = await axios.get(zenrowsUrl, {
      params: {
        url: baseUrl,
        apikey: zenrowsKey,
        js_render: "true",
        json_response: "true",
        premium_proxy: "true"
      }
    });

    const html = res.data.html ?? '';
    const $ = cheerio.load(html);

    const links = $('a[href]')
      .map((_, el) => $(el).attr('href'))
      .get()
      .filter((href) =>
        typeof href === 'string' &&
        href.startsWith('/fr/fr/ls/') &&
        href.endsWith('fr_fr') &&
        !href.includes('customer') &&
        !href.includes('sale') &&
        !href.includes('contact') &&
        !href.includes('store-locator')
      )
      .map((href) => `https://www.goldengoose.com${href}`);

    console.log(`🔗 ${links.length} catégories trouvées`);
    return links.slice(0, 5);
  } catch (err) {
    console.error('❌ Erreur récupération catégories', err);
    return [];
  }
}