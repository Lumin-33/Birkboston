require('dotenv').config({ path: '.env.local' });
// scripts/fix-null-pipedrive-deals.js (version autonome sans import leads.js !)

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const FIELD_IDS = {
  prenom:        'f9698b1e301a865f157c896a6847525704d1ef10',
  nom:           'd7e4603534bd536891fc2b96af7ae5ba19b19d03',   
  email:         '4003e4e12ce33ee58f933ea2b0c3ce93b1fe85d1',  
  phone:         '061696d68af90bc9a537a9232fc9bf45e25a7032',               
  address:       '2e8a383ecaa81a2cfc25e849eb230bf33d1ad887',   
  orderid:       '0897de8bdeb803b2711f0d0f403e74a997e83a05',  
  shop:          '98316ddf65739a1707c7ab853bac2a82e62e5118',   
  customdomain:  '9510a4dd8f462537d8da7264d65e58fdc2bf9dc6',   
  status:        '412e687792b54bf2422e1d791eb097c3c2247cb2',   
  createdat:     '1b0e55519adcb018ac8eafd2a3542bcb56239577'   
};
const { createClient } = require('@supabase/supabase-js');

const PIPEDRIVE_API_TOKEN = process.env.PIPEDRIVE_API_TOKEN;
const PIPEDRIVE_BASE_URL = 'https://api.pipedrive.com/v1';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Version embarquée de getLeadByOrderId (plus d'import externe)
async function getLeadByOrderId(order_id) {
  const { data, error } = await supabase
    .from('checkout_leads')
    .select(`
      first_name, last_name, email, phone, address, zip, city, country, amount,
      shop_domain, custom_domain, order_id, status, created_at, products
    `)
    .eq('order_id', order_id)
    .single();
  if (error) return null;
  return data;
}

async function fetchAllDealsWithNullTitle() {
  const res = await fetch(`${PIPEDRIVE_BASE_URL}/deals?api_token=${PIPEDRIVE_API_TOKEN}&start=0&limit=500`);
  const { data } = await res.json();
  return data.filter(deal => deal.title.startsWith('[null]'));
}

async function updateDealTitleAndShop(deal, custom_domain) {
  await fetch(`${PIPEDRIVE_BASE_URL}/deals/${deal.id}?api_token=${PIPEDRIVE_API_TOKEN}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `[${custom_domain}] ${deal.title.split('] ')[1]}`,
      [FIELD_IDS.shop]: custom_domain,
    }),
  });
}

// Ajout : fonction pour corriger le prix
async function updateDealPrice(deal, correctAmount) {
  await fetch(`${PIPEDRIVE_BASE_URL}/deals/${deal.id}?api_token=${PIPEDRIVE_API_TOKEN}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      value: correctAmount ? parseFloat(Number(correctAmount).toFixed(2)) : 0,
    }),
  });
}

async function main() {
  const deals = await fetchAllDealsWithNullTitle();
  console.log(`Found ${deals.length} deal(s) to update`);
  for (const deal of deals) {
    const orderId = deal.title.split('] ')[1];
    const lead = await getLeadByOrderId(orderId);
    if (lead?.custom_domain) {
      await updateDealTitleAndShop(deal, lead.custom_domain);
      console.log(`✅ Updated deal ${deal.id} with custom_domain ${lead.custom_domain}`);
    } else {
      console.log(`⚠️  Lead/order not found for deal ${deal.id}, order_id: ${orderId}`);
    }
    // Correction du prix
    if (lead?.amount) {
      await updateDealPrice(deal, lead.amount);
      console.log(`💰 Updated price for deal ${deal.id} : ${lead.amount}`);
    }
  }
}

main();