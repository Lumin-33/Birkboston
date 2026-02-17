// app/api/supplier/shops/route.ts
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextRequest, NextResponse } from 'next/server';
import type { Database } from '@/types/supabase.types';

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = createMiddlewareClient<Database>({ req: request, res: response });

  // 1. Récupère l'user connecté
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // 2. Récupère le supplier associé à l’email du user
  const { data: supplier } = await supabase
    .from('suppliers')
    .select('id')
    .eq('email', user.email)
    .single();

  if (!supplier) return NextResponse.json({ error: 'No supplier found' }, { status: 404 });

  // 3. Liste les shops associés à ce supplier
  const { data: shops, error } = await supabase
    .from('shops')
    .select('*')
    .eq('supplier_id', supplier.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ shops });
}
