// app/api/vercel/env/[projectId]/route.ts
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: { projectId: string } }
) {
  try {
    const projectId = params.projectId;

    if (!projectId) {
      return NextResponse.json(
        { error: "Missing projectId" },
        { status: 400 }
      );
    }

    const token = process.env.VERCEL_TOKEN
    const teamId = process.env.VERCEL_TEAM_ID;

    if (!token) {
      console.error("❌ Missing VERCEL_TOKEN in server env");
      return NextResponse.json(
        { error: "Missing VERCEL_TOKEN in server environment" },
        { status: 500 }
      );
    }

    const url = `https://api.vercel.com/v10/projects/${projectId}/env${
      teamId ? `?teamId=${teamId}` : ""
    }`;

    console.log("🔍 Fetching Vercel ENV:", url);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    const json = await res.json();

    if (!res.ok) {
      console.error("❌ Vercel ENV fetch failed:", json);
      return NextResponse.json(
        { error: "Vercel fetch error", details: json },
        { status: res.status }
      );
    }

    const envs = (json.envs || []).map((env: any) => ({
      id: env.id,
      key: env.key,
      value: env.value || "(empty)",
      type: env.type,
      target: env.target,
      createdAt: env.createdAt,
    }));

    return NextResponse.json({
      ok: true,
      count: envs.length,
      envs,
    });
  } catch (err: any) {
    console.error("❌ /api/vercel/env error:", err);
    return NextResponse.json(
      { error: err.message || "Unknown error" },
      { status: 500 }
    );
  }
}
