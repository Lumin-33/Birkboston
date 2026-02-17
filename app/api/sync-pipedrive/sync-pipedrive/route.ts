import { NextResponse } from "next/server";
import { getAllLeads } from "@/lib/supabase/leads";
import { createOrUpdateDeal } from "@/lib/pipedrive";
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST() {
  try {
    // Récupère tous les leads "initiated" non synchronisés
    const leads = await getAllLeads("initiated");
    const results = [];

    for (const lead of leads) {
      const res = await createOrUpdateDeal(lead);

      // Si succès, on marque ce lead comme "pushed"
      if (res.success) {
        await supabase
          .from('checkout_leads')
          .update({ synced_to_pipedrive: true })
          .eq('order_id', lead.order_id);
      }

      results.push({ order_id: lead.order_id, pipedrive: res });
    }

    return NextResponse.json({ success: true, count: results.length, details: results });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}