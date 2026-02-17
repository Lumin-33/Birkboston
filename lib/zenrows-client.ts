

import * as cheerio from "cheerio";

export async function scrapeProductWithZenRows(url: string) {
  const apiKey = process.env.ZENROWS_API_KEY;
  if (!apiKey) throw new Error("ZENROWS_API_KEY is not set in .env");

  const zenUrl = `https://api.zenrows.com/v1/?apikey=${apiKey}&url=${encodeURIComponent(url)}&premium_proxy=true&js_render=true`;

  const res = await fetch(zenUrl);
  if (!res.ok) throw new Error(`ZenRows request failed: ${res.status}`);
  const html = await res.text();

  const $ = cheerio.load(html);

  const name = $("h1[itemprop='name']").text().trim();
  const price = $("span[itemprop='price']").attr("content") || "";
  const imageUrls = $("img[itemprop='image']")
    .map((_, el) => $(el).attr("src"))
    .get()
    .filter(Boolean);

  const sizes = $(".product-size-selector label")
    .map((_, el) => $(el).text().trim())
    .get();

  const slug = url.split("/").pop()?.replace(".html", "") || "";

  return {
    name,
    price,
    imageUrls,
    sizes,
    slug,
    url,
  };
}