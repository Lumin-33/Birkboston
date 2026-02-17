//app/api/products/upload/route.ts
import { NextResponse } from "next/server";
import createClient from "@/lib/supabase/service-client";
import { parseCSVBuffer, validateAndEnrichProducts } from "@/lib/products/upload-utils";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const supabase = createClient;
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json({ error: "Unsupported content type" }, { status: 400 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const shopId = formData.get("shop_id") as string;
    if (!file || !shopId) {
      return NextResponse.json({ error: "Missing file or shop_id" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsedRows = parseCSVBuffer(buffer);
    const { validProducts, skipped } = await validateAndEnrichProducts(parsedRows, shopId, supabase);

    if (validProducts.length > 0) {
      const { error } = await supabase.from("products").insert(validProducts);
      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      inserted: validProducts.length,
      skipped: skipped.length,
    });
  } catch (err: any) {
    console.error("UPLOAD ERROR", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
