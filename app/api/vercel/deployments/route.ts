// app/api/vercel/deployments/route.ts
import { vercelClient } from "@/lib/vercel";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  if (!projectId)
    return new Response("Missing projectId", { status: 400 });

  const teamId = process.env.VERCEL_TEAM_ID;

  const params = new URLSearchParams({
    projectId,
    limit: "50",
  });

  if (teamId) params.set("teamId", teamId);

  // 🚀 IMPORTANT : v6 sinon Vercel ignore projectId
  const data = await vercelClient(`/v6/deployments?${params.toString()}`);

  return Response.json({
    deployments: data.deployments ?? data.items ?? data ?? [],
  });
}
