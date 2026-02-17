// app/api/check-supplier/route.ts
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { Database } from '@/types/supabase.types';

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = createMiddlewareClient<Database>({ req: request, res: response });
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  // Check role dans user_metadata OU existence dans suppliers
  const isSupplier = user.user_metadata?.role === "supplier";
  // Optionnel : check dans la table suppliers
  // ... requête vers ta table suppliers par user.email ou user_id ...

  if (!isSupplier /* && pas trouvé en table suppliers */) {
    return new Response(JSON.stringify({ error: 'Not supplier' }), { status: 403 });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}
