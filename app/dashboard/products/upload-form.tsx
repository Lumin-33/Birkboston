//app/dashboard/products/upload-form.tsx
import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { randomUUID } from "crypto";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const name = formData.get("name") as string;
    const description = formData.get("description") as string | null;
    const slug = formData.get("slug") as string;
    const price = parseFloat(formData.get("price") as string);
    const old_price = formData.get("old_price") ? parseFloat(formData.get("old_price") as string) : null;
    const stock = parseInt(formData.get("stock") as string);
    const color = formData.get("color") as string;
    const sizes = formData.get("sizes")
      ? (formData.get("sizes") as string).split(",").map(s => s.trim()).filter(Boolean)
      : null;
    const shop_id = formData.get("shop_id") as string;
    const source_url = formData.get("source_url") as string | null;
    const files = formData.getAll("images") as File[];

    // Upload images comme avant
    const imageUrls: string[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `${slug}/${randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, file, {
        contentType: file.type,
      });
      if (uploadError) {
        console.error("Upload error", uploadError);
        return NextResponse.json({ success: false, error: uploadError.message }, { status: 500 });
      }
      const publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
      imageUrls.push(publicUrl);
    }

    // Mapping dynamique de catégorie via couleur (déjà ok)
    let category_id: string | null = null;
    const { data: mapping } = await supabase
      .from("color_mappings")
      .select("category_id")
      .eq("color", color)
      .eq("shop_id", shop_id)
      .single();
    if (mapping?.category_id) category_id = mapping.category_id;

    // Insertion produit
    const { error: insertError } = await supabase.from("products").insert({
      id: randomUUID(),
      shop_id,
      name,
      description,
      slug,
      price,
      old_price,
      stock,
      color,
      sizes, // jsonb
      category_id,
      images: imageUrls,
      image_url: imageUrls[0],
      source_url,
      is_active: true,
    });

    if (insertError) {
      console.error("Insert error", insertError);
      return NextResponse.json({ success: false, error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API error", error);
    return NextResponse.json({ success: false, error: "Unexpected error" }, { status: 500 });
  }
}
