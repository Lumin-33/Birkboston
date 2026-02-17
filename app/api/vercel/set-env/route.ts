// app/api/vercel/set-env/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { projectId, env } = await req.json();

    if (!projectId || !env) {
      return NextResponse.json(
        { error: "Missing projectId or env" },
        { status: 400 }
      );
    }

    const token = process.env.VERCEL_TOKEN;
    const teamId = process.env.VERCEL_TEAM_ID;

    if (!token) {
      return NextResponse.json(
        { error: "Missing VERCEL_TOKEN in environment" },
        { status: 500 }
      );
    }

    const teamParam = teamId ? `?teamId=${teamId}` : "";

    // ---------------------------------------------------------------------
    // 1️⃣ Récupérer variables existantes
    // ---------------------------------------------------------------------
    const existingRes = await fetch(
      `https://api.vercel.com/v10/projects/${projectId}/env${teamParam}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );

    const existingJson = await existingRes.json();

    if (!existingRes.ok) {
      console.error("❌ Error fetching Vercel envs:", existingJson);
      return NextResponse.json(
        { error: "Unable to fetch current Vercel env vars", details: existingJson },
        { status: existingRes.status }
      );
    }

    const existingVars: any[] = existingJson.envs || [];

    // ---------------------------------------------------------------------
    // 2️⃣ Préparer updates & créations
    // ---------------------------------------------------------------------
    const toUpdate: any[] = [];
    const toCreate: any[] = [];

    for (const [key, value] of Object.entries(env)) {
      const found = existingVars.find((v) => v.key === key);

      if (found) {
        toUpdate.push({
          id: found.id,
          key,
          value,
          target: ["production", "preview", "development"],
        });
      } else {
        toCreate.push({
          key,
          value,
          type: "plain",
          target: ["production", "preview", "development"],
        });
      }
    }

    // ---------------------------------------------------------------------
    // 3️⃣ Exécuter les updates
    // ---------------------------------------------------------------------
    for (const u of toUpdate) {
      const updateRes = await fetch(
        `https://api.vercel.com/v10/projects/${projectId}/env/${u.id}${teamParam}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            value: u.value,
            target: u.target,
          }),
        }
      );

      if (!updateRes.ok) {
        const err = await updateRes.json();
        console.error(`❌ Failed to update env ${u.key}`, err);
      }
    }

    // ---------------------------------------------------------------------
    // 4️⃣ Créer nouvelles variables
    // ---------------------------------------------------------------------
    if (toCreate.length > 0) {
      const createRes = await fetch(
        `https://api.vercel.com/v10/projects/${projectId}/env${teamParam}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(toCreate),
        }
      );

      const createJson = await createRes.json();

      if (!createRes.ok) {
        console.error("❌ Failed to create env vars:", createJson);
        return NextResponse.json(
          { error: "Failed to create env vars", details: createJson },
          { status: 500 }
        );
      }
    }

    // ---------------------------------------------------------------------
    // 5️⃣ Retour succès
    // ---------------------------------------------------------------------
    return NextResponse.json({
      ok: true,
      updated: toUpdate.length,
      created: toCreate.length,
      message: "Environment variables synchronized with Vercel",
    });

  } catch (error: any) {
    console.error("🔥 set-env route error", error);
    return NextResponse.json(
      { error: error.message || "Unknown internal error" },
      { status: 500 }
    );
  }
}
