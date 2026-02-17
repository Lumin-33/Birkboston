// app/api/github/create-from-template/route.ts
export async function POST(req: Request) {
  const { repoName, templateOwner, templateRepo } = await req.json();
  const token = process.env.GITHUB_TOKEN!;

  const res = await fetch(
    `https://api.github.com/repos/${templateOwner}/${templateRepo}/generate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.baptiste-preview+json",
      },
      body: JSON.stringify({
        name: repoName,
        private: true,
        owner: process.env.GITHUB_DEFAULT_OWNER, // toi, ta orga
      }),
    }
  );

  if (!res.ok) {
    return new Response("GitHub template error", { status: 500 });
  }

  const data = await res.json();
  return Response.json({
    full_name: data.full_name,
    html_url: data.html_url,
  });
}
