import { scrapeProductDetails } from '@/lib/scrapeProductDetails';
import { insertProduct } from '@/lib/scrapers/insert-to-supabase';
import 'dotenv/config';
import fs from 'fs/promises';
import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const limitArg = args.find(arg => arg.startsWith('--limit='));
const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : undefined;
const shopArg = args.find(arg => arg.startsWith('--shop='));
const shopName = shopArg ? shopArg.split('=')[1] : 'Mygoose';

const scrapedProducts: any[] = [];
const failedUrls: string[] = [];
let errorCount = 0;

async function fetchCategoryUrls(): Promise<string[]> {
  const baseUrl = 'https://www.goldengoose.com/fr/fr/';
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle2' });
  const html = await page.content();
  await browser.close();

  const $ = cheerio.load(html);
  const links = $("a[href]")
    .map((_, el) => $(el).attr("href"))
    .get()
    .filter((href) =>
      typeof href === "string" &&
      href.startsWith("/fr/fr/ls/") &&
      href.endsWith("fr_fr") &&
      !href.includes("customer") &&
      !href.includes("sale") &&
      !href.includes("contact") &&
      !href.includes("store-locator")
    )
    .map((href) => `https://www.goldengoose.com${href}`);

  console.log(`🔗 ${links.length} catégories trouvées`);
  return links.slice(0, 5);
}

async function fetchProductUrlsFromCategory(url: string): Promise<string[]> {
  console.log(`🧪 Scraping : ${url}`);
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/113 Safari/537.36");
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "networkidle2" });

  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 300;
      const timer = setInterval(() => {
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= document.body.scrollHeight) {
          clearInterval(timer);
          resolve(null);
        }
      }, 200);
    });
  });

  try {
    await page.waitForSelector("a[href*='cod-']", { timeout: 8000 });
  } catch (e) {
    console.warn("⚠️ Aucun produit détecté (timeout)");
  }

  const html = await page.content();
  const $ = cheerio.load(html);
  const base = new URL(url).origin;

  const links = $("a[href]")
    .map((_, el) => $(el).attr("href"))
    .get()
    .filter((href) =>
      typeof href === "string" &&
      href.includes("/fr/fr/") &&
      href.includes("-cod-") &&
      href.endsWith(".html")
    )
    .map((href) => (href.startsWith("http") ? href : base + href));

  await browser.close();
  console.log(`🔗 ${links.length} produits trouvés`);
  return links.slice(0, 2);
}

async function scrapeFullSite() {
  const allProductUrls = new Set<string>();
  const categories = await fetchCategoryUrls();

  for (const categoryUrl of categories) {
    try {
      const productUrls = await fetchProductUrlsFromCategory(categoryUrl);
      const selectedUrls = limit ? productUrls.slice(0, limit) : productUrls;
      selectedUrls.forEach(url => allProductUrls.add(url));
    } catch (err) {
      console.error(`❌ Erreur scraping catégorie : ${categoryUrl}`, err);
      errorCount++;
    }
  }

  console.log(`📦 ${allProductUrls.size} URLs produits trouvés.`);

  for (const productUrl of allProductUrls) {
    try {
      const product = await scrapeProductDetails(productUrl);
      if (product) {
        const cleanProduct = product as any;
        cleanProduct.sizes = Array.isArray(cleanProduct.sizes) ? cleanProduct.sizes : [];
        cleanProduct.color = typeof cleanProduct.color === 'string' ? cleanProduct.color : null;
        cleanProduct.sourceUrl = productUrl;

        scrapedProducts.push(cleanProduct);

        if (!isDryRun) {
          await insertProduct(cleanProduct, shopName);
        } else {
          console.log(`🧪 [dry-run] Produit simulé : ${product.slug}`);
        }
      }
    } catch (err) {
      console.error(`❌ Erreur scraping produit : ${productUrl}`, err);
      failedUrls.push(productUrl);
      errorCount++;
    }
  }

  const timestamp = new Date().toISOString().replace(/[:]/g, '-').slice(0, 16);
  const reportPath = `logs/scrape-report-${timestamp}.json`;

  const report = {
    shop: shopName,
    isDryRun,
    totalUrls: allProductUrls.size,
    scrapedCount: scrapedProducts.length,
    errors: errorCount,
    failedUrls,
    timestamp,
    products: scrapedProducts,
  };

  await fs.mkdir('logs', { recursive: true });
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');
  console.log(`📝 Rapport enregistré dans ${reportPath}`);

  console.log('✅ Scraping complet terminé.');
}

scrapeFullSite();