//scripts/collect-product-urls.ts
import "dotenv/config";
import fs from "fs/promises";
// import fetch from "node-fetch";
import axios from "axios";
import * as cheerio from "cheerio";
import puppeteer from "puppeteer";

const zenrowsKey = process.env.ZENROWS_API_KEY!;
if (!zenrowsKey) throw new Error("❌ ZENROWS_API_KEY manquant dans .env");

const baseUrl = "https://www.goldengoose.com/fr/fr/";

async function extractCategoryLinks(): Promise<string[]> {
  const zenrowsUrl = 'https://api.zenrows.com/v1/';
  console.log(`🔍 Chargement de la page d’accueil : ${baseUrl}`);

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

    const data = res.data;
    const html = data.html ?? "";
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
    return links.slice(0, 5); // Limite à 5 pour batch test
  } catch (err) {
    console.error(`❌ Erreur lors de la récupération des catégories`, err);
    return [];
  }
}

async function scrapeListingPage(url: string): Promise<string[]> {
  console.log(`🧪 Test Puppeteer sur : ${url}`);
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/113 Safari/537.36");
  await page.setViewport({ width: 1280, height: 800 });

  await page.goto(url, { waitUntil: "networkidle2" });

  // Simule un scroll pour charger tout le contenu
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
    console.warn("⚠️ Aucun produit détecté visuellement (waitForSelector timeout)");
  }

  const html = await page.content();
  console.log("🧾 Taille du HTML :", html.length);

  await fs.mkdir("logs", { recursive: true });
  await fs.writeFile("logs/debug-super-star.html", html, "utf-8");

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
  console.log(`🔗 ${links.length} liens trouvés avec Puppeteer sur ${url}`);
  return links.slice(0, 2); // ⚠️ Limite à 2 produits par catégorie
}

async function run() {
  const allUrls = new Set<string>();
  const categories = await extractCategoryLinks();

  for (const relative of categories) {
    const page = relative.startsWith("http") ? relative : `https://www.goldengoose.com${relative}`;
    try {
      const urls = await scrapeListingPage(page);
      urls.forEach((url) => allUrls.add(url));
    } catch (err) {
      console.error(`❌ Erreur inattendue sur ${page}`, err);
    }
  }

  await fs.mkdir("data", { recursive: true });
  await fs.writeFile("data/product-urls.json", JSON.stringify([...allUrls], null, 2), "utf-8");
  console.log(`✅ ${allUrls.size} URL(s) enregistrées dans data/product-urls.json`);
}

run();