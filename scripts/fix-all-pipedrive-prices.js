require('dotenv').config({ path: '.env.local' });

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const PIPEDRIVE_API_TOKEN = process.env.PIPEDRIVE_API_TOKEN;
const PIPEDRIVE_BASE_URL = 'https://api.pipedrive.com/v1';

// Liste tous les deals (affaires)
async function fetchAllDeals() {
  const res = await fetch(`${PIPEDRIVE_BASE_URL}/deals?api_token=${PIPEDRIVE_API_TOKEN}&start=0&limit=500`);
  const { data } = await res.json();
  return data;
}

// Supprime chaque deal (affaire) un par un
async function deleteAllDeals() {
  const deals = await fetchAllDeals();
  if (!deals.length) {
    console.log('Aucune affaire à supprimer.');
    return;
  }
  for (const deal of deals) {
    await fetch(`${PIPEDRIVE_BASE_URL}/deals/${deal.id}?api_token=${PIPEDRIVE_API_TOKEN}`, {
      method: 'DELETE',
    });
    console.log(`❌ Affaire supprimée (deal ID ${deal.id})`);
  }
  console.log('✅ Toutes les affaires ont été supprimées !');
}

deleteAllDeals();