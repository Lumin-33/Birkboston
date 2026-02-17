//app/api/github/repos/route.ts)
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const token = process.env.GITHUB_TOKEN!; // token d'app / PAT
  
  const res = await fetch("https://api.github.com/user/repos?per_page=100", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (!res.ok) {
    return new Response("GitHub error", { status: 500 });
  }

  const data = await res.json();
  return Response.json(
    data.map((r: any) => ({
      full_name: r.full_name,   // owner/repo
      html_url: r.html_url,
      private: r.private,
    }))
  );
}
