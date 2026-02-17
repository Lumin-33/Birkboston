// app/api/version/route.ts (Next.js App Router)
export async function GET() {
  return Response.json({
    env: process.env.VERCEL_ENV,             // 'production' | 'preview' | 'development'
    ref: process.env.VERCEL_GIT_COMMIT_REF,  // branche déployée
    sha: process.env.VERCEL_GIT_COMMIT_SHA,  // commit
  });
}
