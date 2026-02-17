//app/api/categories/soldout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import supabase from "@/lib/supabase/service-client"; // service role
// Si tu préfères forcer l’authentification, importe et vérifie ici ton guard admin.

const Body = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).optional(),
  is_sold_out: z.boolean(),
  sold_out_message: z.string().max(1000).nullable().optional(),
}).refine((v) => v.id || v.slug, { message: "Provide either id or slug" });

export async function PATCH(req: NextRequest) {
  try {
    const json = await req.json();
    const body = Body.parse(json);

    const match = body.id ? { id: body.id } : { slug: body.slug! };

    const { data, error } = await supabase
      .from("categories")
      .update({
        is_sold_out: body.is_sold_out,
        sold_out_message: body.sold_out_message ?? null,
      })
      .match(match)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, category: data });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message ?? "Invalid payload" }, { status: 400 });
  }
}
