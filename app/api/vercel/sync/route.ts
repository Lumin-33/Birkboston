// app/api/vercel/sync/route.ts
import { NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  const supabase = createRouteHandlerClient({ cookies });

  try {
    const { vercelProjectId, shopId } = await req.json();

    const projectId = vercelProjectId; // ✅ correct

    if (!projectId) {
      return NextResponse.json(
        { error: "Missing vercelProjectId" },
        { status: 400 }
      );
    }

    let finalEnv: Record<string, string> = {};

    // --------------------------------------------------------
    // 1️⃣ Charger les infos du shop si shopId fourni
    // --------------------------------------------------------
    if (shopId) {

      const { data: shop } = await supabase
        .from("shops")
        .select("*")
        .eq("id", shopId)
        .single();

      if (shop) {
        finalEnv = {
          SHOP_ID: shop.id,
          SHOP_NAME: shop.name,
          NEXT_PUBLIC_SHOP_NAME: shop.name,
          NEXT_PUBLIC_SHOP_DOMAIN: shop.custom_domain || "",
          META_PIXEL_ID: shop.facebook_pixel_id || shop.meta_pixel_id || "",
          META_CAPI_TOKEN: shop.facebook_capi_token || "",
          META_CAPI_TEST_EVENT_CODE: shop.facebook_capi_test_event_code || "",
          TIKTOK_PIXEL_ID: shop.tiktok_pixel_id || "",
        };
      }

      const { data: envVars } = await supabase
        .from("shop_env_variables")
        .select("key,value")
        .eq("shop_id", shopId);

      if (envVars) {
        for (const v of envVars) {
          finalEnv[v.key] = v.value;
        }
      }
    }

    // --------------------------------------------------------
    // 2️⃣ Envoi des variables à Vercel
    // --------------------------------------------------------
    const syncRes = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/vercel/set-env`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          env: finalEnv,
        }),
      }
    );

    const syncJson = await syncRes.json();

    if (!syncRes.ok) {
      return NextResponse.json(
        { error: "Vercel sync failed", details: syncJson },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Environment variables synced to Vercel",
      report: syncJson,
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Unknown server error" },
      { status: 500 }
    );
  }
}
