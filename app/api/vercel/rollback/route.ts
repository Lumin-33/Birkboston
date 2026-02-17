import { vercelClient } from "@/lib/vercel";

export async function POST(req: Request) {
  const { deploymentId } = await req.json();

  if (!deploymentId) {
    return new Response("deploymentId required", { status: 400 });
  }

  const res = await vercelClient(`/v13/deployments/${deploymentId}/restore`, {
    method: "POST",
  });

  return Response.json(res);
}
