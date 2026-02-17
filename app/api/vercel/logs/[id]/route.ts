import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  context: { params?: { id?: string } }
) {
  const deploymentId = context.params?.id;

  if (!deploymentId) {
    return NextResponse.json(
      { error: "Missing deployment id" },
      { status: 400 }
    );
  }

  const token = process.env.VERCEL_TOKEN;
  const teamId = process.env.VERCEL_TEAM_ID;

  const url =
    `https://api.vercel.com/v2/deployments/${deploymentId}/events` +
    (teamId ? `?teamId=${teamId}` : "");

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("Error logs:", data);
    return NextResponse.json({ error: data }, { status: res.status });
  }

  return NextResponse.json(data);
}
