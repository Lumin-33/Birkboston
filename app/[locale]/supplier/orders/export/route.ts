// app/api/supplier/orders/export/route.ts
import { NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server-client";
import { parse } from "json2csv";

export async function GET(_request: Request) {
  const supabase = getServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Sécurise: email obligatoire
  const email: string | undefined = user?.email ?? undefined;
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Récupérer l'id fournisseur lié à cet utilisateur
  const { data: supplierRow, error: supplierErr } = await supabase
    .from("suppliers" as any) // évite les inférences 'never' si le typage de DB n'est pas relié
    .select("id")
    .eq("email", email as any)
    .maybeSingle();

  if (supplierErr) {
    return NextResponse.json({ error: supplierErr.message }, { status: 500 });
  }

  // On extrait l'id de façon sûre (sans accéder à une propriété sur un type 'never')
  const supplierId: string | undefined = (supplierRow as { id?: string } | null)?.id;
  if (!supplierId) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  // Récupérer les commandes associées
  const { data: orders, error } = await supabase
    .from("supplier_orders" as any)
    .select("order_id, status, created_at, updated_at")
    .eq("supplier_id", supplierId as any);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const csv = parse(orders ?? []);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=supplier_orders.csv",
    },
  });
}
