//lib/payment/sogecommerce.ts
export async function createSogecommerceFormToken(
  orderId: string,
  orderTrackingId: string,
  amount: number,
  customer: {
    email: string;
    firstName?: string;
    lastName?: string;
    address?: string;
    city?: string;
    zip?: string;
    country?: string;
    locale?: string;
    shopDomain?: string;
  }
): Promise<any> {
  const baseUrl = process.env.SITE_URL || 'https://freshmode.fr/';

  const bodyPayload = {
    orderId,
    orderTrackingId,
    amount,
    customer,
  };

  // 🔍 DEBUG: Vérifie ce que tu envoies à l'API
  console.log("➡️ FRONTEND → API /sogecommerce/create", bodyPayload);

  const response = await fetch(`${baseUrl}/api/sogecommerce/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  const raw = await response.text();
  console.log('🧾 Raw response from /api/sogecommerce/create:', raw);

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error(`❌ Réponse non JSON : ${raw}`);
  }

  if (!response.ok) {
    console.error('❌ Erreur HTTP:', response.status, raw);
    throw new Error(`❌ Erreur HTTP (${response.status}): ${raw}`);
  }

  // --- Le backend te retourne formData, pas formToken
  if (!data?.formData) {
    console.error('❌ formData manquant. Données retournées :', data);
    throw new Error(`❌ formData manquant: ${JSON.stringify(data)}`);
  }

  console.log('✅ formData reçu :', data.formData);
  return data.formData;
}
