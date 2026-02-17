import { NextResponse } from "next/server";

export async function GET() {
    const teamId = process.env.VERCEL_TEAM_ID;
    const token = process.env.VERCEL_TOKEN;

    if (!token) {
        return NextResponse.json(
            { projects: [], error: "Missing VERCEL_TOKEN" },
            { status: 400 }
        );
    }

    const baseUrl = "https://api.vercel.com/v9/projects";
    const url = teamId ? `${baseUrl}?teamId=${teamId}` : baseUrl;

    try {
        const res = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
        });

        const data = await res.json();

        if (!res.ok) {
            // Normalize error shape for the client
            return NextResponse.json(
                { projects: [], error: data?.error || `Vercel API error ${res.status}` },
                { status: 200 }
            );
        }

        // Ensure a consistent shape
        const projects = Array.isArray((data as any)?.projects) ? (data as any).projects : (Array.isArray(data) ? data : []);
        return NextResponse.json({ projects });
    } catch (err: any) {
        return NextResponse.json(
            { projects: [], error: err?.message || "Unexpected error" },
            { status: 200 }
        );
    }
}
