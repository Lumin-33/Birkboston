// /lib/payment/providerConfig.ts
import { createClient } from '@supabase/supabase-js';

type Provider = 'paypal' | 'sogecommerce' | 'applepay';

type ProviderConfig = {
  clientId?: string;
  secret?: string;
  merchantId?: string;
  [key: string]: string | undefined;
};

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY! // Utilise une clé Service Role côté backend uniquement !
);

async function getConfigFromDatabase(shopId: string, provider: Provider): Promise<ProviderConfig | null> {
  const { data, error } = await supabase
    .from('provider_configs')
    .select('key, value')
    .eq('shop_id', shopId)
    .eq('provider', provider);

  if (error || !data || data.length === 0) return null;

  // Transforme le tableau de résultats en objet { key: value }
  return data.reduce((acc, { key, value }) => ({ ...acc, [key]: value }), {} as ProviderConfig);
}

export async function getProviderConfig(shopId: string, provider: Provider): Promise<ProviderConfig> {
  // 1. Essaye la DB en priorité
  const dbConfig = await getConfigFromDatabase(shopId, provider);
  if (dbConfig && Object.values(dbConfig).some(Boolean)) return dbConfig;

  // 2. Fallback sur les variables d'environnement (.env)
  const slug = shopId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  let config: ProviderConfig = {};
  switch (provider) {
    case 'paypal':
      config.clientId = process.env[`PAYPAL_CLIENT_ID_${slug}`] || process.env.PAYPAL_CLIENT_ID;
      config.secret = process.env[`PAYPAL_SECRET_${slug}`] || process.env.PAYPAL_SECRET;
      break;
    case 'sogecommerce':
      config.merchantId = process.env[`SOGECOMMERCE_MERCHANT_ID_${slug}`] || process.env.SOGECOMMERCE_MERCHANT_ID;
      config.secret = process.env[`SOGECOMMERCE_SECRET_${slug}`] || process.env.SOGECOMMERCE_SECRET;
      break;
    case 'applepay':
      config.merchantId = process.env[`APPLE_MERCHANT_ID_${slug}`] || process.env.APPLE_MERCHANT_ID;
      break;
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }

  // 3. Fallback ultime (log ou erreur explicite)
  if (!Object.values(config).some(Boolean)) {
    throw new Error(`Provider config not found for shop ${shopId} and provider ${provider}`);
  }

  return config;
}
