import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CATEGORIES = {
  homme: '007251b9-78cb-4cf7-8658-1c7e9e96bced',
  femme: '71079120-bebf-442b-9f0f-a427ed7c7b71',
};

const detectCategory = (name: string): 'homme' | 'femme' | null => {
  const lower = name.toLowerCase();
  if (/(homme|man|men)/.test(lower)) return 'homme';
  if (/(femme|woman|women)/.test(lower)) return 'femme';
  return null;
};

async function run() {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name')
    .is('category_id', null);

  if (error) throw error;
  if (!products) return;

  let updates = 0;

  for (const prod of products) {
    const cat = detectCategory(prod.name);
    if (!cat) continue;

    const { error: updErr } = await supabase
      .from('products')
      .update({ category_id: CATEGORIES[cat] })
      .eq('id', prod.id);

    if (updErr) {
      console.error(`Erreur pour ${prod.name}:`, updErr.message);
    } else {
      console.log(`✔️ ${prod.name} → ${cat}`);
      updates++;
    }
  }

  console.log(`Fini. ${updates} produits mis à jour.`);
}

run().catch((err) => {
  console.error('Erreur script:', err);
  process.exit(1);
});
