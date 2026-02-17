import { NextResponse } from 'next/server';
import { generateEmailJwt } from '@/lib/auth/generateEmailJwt';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const secretHeader = req.headers.get('x-send-email-secret');
    const SEND_EMAIL_SECRET = process.env.SEND_EMAIL_SECRET;
    if (!SEND_EMAIL_SECRET) {
      return NextResponse.json({ error: 'Server not configured (SEND_EMAIL_SECRET missing)' }, { status: 500 });
    }
    if (!secretHeader || secretHeader !== SEND_EMAIL_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { role, shop, sub, expiresInSeconds } = body as { role?: string; shop?: string; sub?: string; expiresInSeconds?: number };

    // Simple validation
    if (role && !['system', 'service', 'shop'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const token = await generateEmailJwt({ role: (role as any) ?? 'service', shop, sub, expiresInSeconds });

    return NextResponse.json({ token, expiresInSeconds: expiresInSeconds ?? 3600 });
  } catch (err: any) {
    console.error('/api/admin/generate-email-token error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
