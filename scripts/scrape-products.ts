// scripts/scrape-products.ts
const productUrls = [
  "https://www.goldengoose.com/fr/fr/super-star-pour-femme-paillettes-noires-avec--toile-en-daim-noir-et-empi-cements-en-cuir-cod-GWF00103.F006679.90100.html"
];

const shop_ids= "a71800ae-887f-4273-9e21-1c365dddb84a";
const endpoints = "http://localhost:3001/api/scrape-any";

(async () => {
  for (const url of productUrls) {
    try {
      const res = await fetch(endpoints, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, shop_ids }),
      });

      const json = await res.json();
      if (!res.ok) {
        console.error(`❌ Erreur pour ${url} :`, json);
      } else {
        console.log(`✅ Scraping réussi : ${json.product?.name}`);
      }
    } catch (err) {
      console.error(`❌ Exception pour ${url} :`, err);
    }
  }
})();
