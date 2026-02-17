const PIPEDRIVE_API_TOKEN = process.env.PIPEDRIVE_API_TOKEN!;
const PIPEDRIVE_BASE_URL = 'https://api.pipedrive.com/v1';

// Remplace chaque champ par l’ID réel obtenu sur Pipedrive (clic “...” > Copier l’ID du champ)
export const FIELD_IDS = {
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

interface Lead {
  first_name?: string;
  last_name?: string;
  email: string;
  phone?: string;
  address?: string;
  zip?: string;
  city?: string;
  country?: string;
  amount?: number;
  shop_domain?: string;
  custom_domain?: string;
  order_id: string;
  status: string;
  created_at?: string;
  products?: any[];
}

function formatProducts(products: any[], custom_domain?: string): string {
  if (!Array.isArray(products)) return "";

  return products
    .map((p, i) => {
      const nom = p.name || p.title || `Produit ${i + 1}`;
      const taille = p.size || p.taille || "";
      const prix = p.price ? `${p.price.toFixed(2)} €` : "";
      const qte = p.quantity ? `x${p.quantity}` : "";
      const lien = p.slug && custom_domain
        ? `[Voir sur le site](${custom_domain}/fr/products/${p.slug})`
        : "";

      return [
        nom,
        taille ? ` | Taille : ${taille}` : "",
        prix ? ` | Prix : ${prix}` : "",
        qte ? ` | Qté : ${qte}` : "",
        lien ? ` | ${lien}` : "",
      ].join("");
    })
    .join("\n");
}

export async function createOrUpdateDeal(lead: Lead) {
  // Adresse complète formatée
  const fullAddress = [lead.address, lead.zip, lead.city, lead.country].filter(Boolean).join(", ");
  // Produits formatés en note
  const noteCommande = formatProducts(lead.products ?? [], lead.custom_domain);

  const payload: any = {
    title: `[${lead.shop_domain}] ${lead.order_id}`,
    value: lead.amount ? parseFloat(Number(lead.amount).toFixed(2)) : 0,
    status: "open",
    [FIELD_IDS.prenom]: lead.first_name ?? "",
    [FIELD_IDS.nom]: lead.last_name ?? "",
    [FIELD_IDS.email]: lead.email,
    [FIELD_IDS.phone]: lead.phone ?? "",
    [FIELD_IDS.address]: fullAddress,
    [FIELD_IDS.orderid]: lead.order_id,
    [FIELD_IDS.shop]: lead.custom_domain ?? "",
    [FIELD_IDS.customdomain]: lead.custom_domain ?? "",
    [FIELD_IDS.status]: lead.status ?? "",
    [FIELD_IDS.createdat]: lead.created_at ?? "",
  };

  const res = await fetch(`${PIPEDRIVE_BASE_URL}/deals?api_token=${PIPEDRIVE_API_TOKEN}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  // Ajout de la note après création du deal (si succès et note)
  if (data.success && noteCommande) {
    const dealId = data.data?.id;
    if (dealId) {
      await fetch(`${PIPEDRIVE_BASE_URL}/notes?api_token=${PIPEDRIVE_API_TOKEN}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: noteCommande,
          deal_id: dealId,
        }),
      });
    }
  }
  return data;
}