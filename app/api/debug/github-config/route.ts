// app/api/debug/github-config/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  // Route de debug pour vérifier la config GitHub
  const config = {
    GITHUB_TOKEN_EXISTS: !!process.env.GITHUB_TOKEN,
    GITHUB_TOKEN_LENGTH: process.env.GITHUB_TOKEN?.length || 0,
    GITHUB_TOKEN_PREFIX: process.env.GITHUB_TOKEN?.substring(0, 7) || 'NOT_SET',
    GITHUB_TEMPLATE_OWNER: process.env.GITHUB_TEMPLATE_OWNER || 'NOT_SET',
    GITHUB_DEFAULT_OWNER: process.env.GITHUB_DEFAULT_OWNER || 'NOT_SET',
    VERCEL_TOKEN_EXISTS: !!process.env.VERCEL_TOKEN,
    VERCEL_TEAM_ID: process.env.VERCEL_TEAM_ID || 'NOT_SET',
  };

  return NextResponse.json(config);
}
