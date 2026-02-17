const PIPEDRIVE_API_TOKEN = process.env.PIPEDRIVE_API_TOKEN!;
const PIPEDRIVE_BASE_URL = 'https://api.pipedrive.com/v1';

// Suppression en masse des deals existants
export async function deleteAllDeals() {
  let start = 0;
  let moreItems = true;

  while (moreItems) {
    const res = await fetch(
      `${PIPEDRIVE_BASE_URL}/deals?start=${start}&api_token=${PIPEDRIVE_API_TOKEN}`
    );
    const data = await res.json();
    const deals = data.data ?? [];
    moreItems = data.additional_data?.pagination?.more_items_in_collection ?? false;
    start = data.additional_data?.pagination?.next_start ?? 0;

    for (const deal of deals) {
      const dealId = deal.id;
      await fetch(
        `${PIPEDRIVE_BASE_URL}/deals/${dealId}?api_token=${PIPEDRIVE_API_TOKEN}`,
        { method: 'DELETE' }
      );
      console.log(`Deal supprimé: ${dealId}`);
    }
  }

  console.log('✅ Tous les deals ont été supprimés.');
}

// Exécution auto si appelé en CLI
(async () => {
  await deleteAllDeals();
})();
