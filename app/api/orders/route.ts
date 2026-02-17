/* eslint-disable @typescript-eslint/no-explicit-any */
//app/api/orders/route.ts
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

// Récupère les leads payés, avec info client et JSON complet des produits
export async function GET() {
  try {
    const { data: leads, error } = await supabase
      .from("checkout_leads")
      .select(
        `order_id, created_at, status, amount, custom_domain,
         first_name, last_name, address, zip, city, country, email,
         phone, products`
      )
      .eq("status", "paid")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // PATCH ICI
    const result = leads.map((l: any) => {
      let produitsArr: any[] = [];
      if (!l.products) {
        produitsArr = [];
      } else if (typeof l.products === "string") {
        try {
          // Si c'est déjà une string JSON, on parse
          produitsArr = JSON.parse(l.products);
        } catch {
          produitsArr = [];
        }
      } else if (Array.isArray(l.products)) {
        produitsArr = l.products;
      } else if (typeof l.products === "object") {
        produitsArr = [l.products];
      }
      // On s'assure d'envoyer une string JSON d'array !
      return {
        order_id: l.order_id,
        created_at: l.created_at,
        status: l.status,
        total: l.amount,
        custom_domain: l.custom_domain,
        customer_name: [l.first_name, l.last_name].filter(Boolean).join(" "),
        customer_email: l.email,
        customer_phone: l.phone || "",
        customer_address: l.address,
        customer_zip: l.zip,
        customer_city: l.city,
        customer_country: l.country,
        produits: JSON.stringify(produitsArr || []),
      };
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Erreur inconnue" },
      { status: 500 }
    );
  }
}
