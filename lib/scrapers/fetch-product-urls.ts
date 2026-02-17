import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

export async function fetchCategoryUrls(): Promise<string[]> {
  const baseUrl = 'https://www.goldengoose.com/fr/fr/';
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(baseUrl, { waitUntil: 'networkidle2' });

  const html = await page.content();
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

  await browser.close();

  console.log(`🔗 ${links.length} catégories trouvées`);
  return links.slice(0, 5); // ou plus
}