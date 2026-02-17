// app/api/newsletter/route.ts
import { NextRequest, NextResponse } from 'next/server';
import supabase from '@/lib/supabase/service-client';

export async function POST(req: NextRequest) {
  try {
    const { email, shopId, source = 'welcome_modal' } = await req.json();
    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Missing email' }, { status: 400 });
    }

    const { error } = await supabase
      .from('newsletter_subscriptions')
      .upsert(
        { email: email.trim().toLowerCase(), shop_id: shopId ?? null, source },
        { onConflict: 'shop_id,email' } // ok si contrainte correspond
      );

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[newsletter] error', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
