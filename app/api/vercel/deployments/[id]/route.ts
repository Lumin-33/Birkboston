import { vercelClient } from "@/lib/vercel";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!id) {
    return Response.json({ error: "Missing deployment id" }, { status: 400 });
  }

  const data = await vercelClient(`/v3/deployments/${id}/events?limit=500`);

  return Response.json(data);
}
