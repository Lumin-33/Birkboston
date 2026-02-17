// lib/supabase/leads.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Liste stricte des champs nécessaires (pour mapping Pipedrive + Lead interface)
const LEAD_FIELDS = `
  first_name,
  last_name,
  email,
  phone,
  address,
  zip,
  city,
  country,
  amount,
  shop_domain,
  custom_domain,
  order_id,
  status,
  created_at,
  products,
  synced_to_pipedrive,
  lead_human_order_id
`;

export async function getAllLeads(status: string = "initiated") {
  const { data, error } = await supabase
    .from('checkout_leads')
    .select(LEAD_FIELDS)
    .eq('status', status)
    .eq('synced_to_pipedrive', false);

  if (error) throw new Error('Erreur : ' + error.message);
  return data;
}

export async function getLeadByOrderId(order_id: string) {
  // 1) Essai sur order_id interne
  let { data, error } = await supabase
    .from('checkout_leads')
    .select(LEAD_FIELDS)
    .eq('order_id', order_id)
    .maybeSingle();

  if (!data && !error) {
    // 2) Fallback sur lead_human_order_id (tm-jul---...)
    const res2 = await supabase
      .from('checkout_leads')
      .select(LEAD_FIELDS)
      .eq('lead_human_order_id', order_id)
      .maybeSingle();

    data = res2.data ?? null;
    error = res2.error ?? null;
  }

  if (error) throw new Error('Lead introuvable : ' + error.message);
  if (!data) throw new Error('Lead introuvable pour order_id ou lead_human_order_id = ' + order_id);

  return data; // Lead
}
