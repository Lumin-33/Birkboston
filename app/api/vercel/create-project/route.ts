// app/api/vercel/create-project/route.ts
export async function POST(req: Request) {
  const { repoFullName, shop } = await req.json();
  const token = process.env.VERCEL_TOKEN!;
  const teamId = process.env.VERCEL_TEAM_ID;

  const res = await fetch("https://api.vercel.com/v10/projects", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: shop.slug,
      framework: "nextjs",
      gitRepository: {
        type: "github",
        repo: repoFullName, // "owner/repo"
      },
      ...(teamId ? { teamId } : {}),
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error(data);
    return new Response("Vercel error", { status: 500 });
  }

  return Response.json({
    projectId: data.id,
    projectName: data.name,
  });
}
