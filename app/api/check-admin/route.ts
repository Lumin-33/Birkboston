//app/api/check-admin/route.ts
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { Database } from '@/types/supabase.types';

export async function GET(request: NextRequest) {
  console.log('[API] /api/check-admin hit');

  const response = NextResponse.next();

  const supabase = createMiddlewareClient<Database>({
    req: request,
    res: response,
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.log('[API] Unauthorized ❌');
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  console.log('[API] Authorized ✅', user.email);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
} 