// app/api/vercel/deploy/route.ts
import { vercelClient } from "@/lib/vercel";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { projectId, repoId, branch = "main", name } = body;

    if (!projectId)
      return Response.json({ error: "Missing projectId" }, { status: 400 });

    if (!repoId)
      return Response.json({ error: "Missing repoId" }, { status: 400 });

    if (!name)
      return Response.json({ error: "Missing name" }, { status: 400 });

    const payload = {
      name,                    // ✔ obligatoire
      target: "production",
      gitSource: {
        type: "github",
        repoId,
        ref: branch,
      },
    };

    console.log("📡 Payload FINAL envoyé à Vercel:", payload);

    const deployment = await vercelClient(
      `/v13/deployments?projectId=${projectId}`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );

    return Response.json(deployment);

  } catch (err: any) {
    console.error("❌ Erreur API Vercel:", err);
    return Response.json(
      { error: err?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
