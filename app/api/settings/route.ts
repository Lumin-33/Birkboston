import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "Email non vérifié. Veuillez confirmer votre adresse avant d'accéder à cette fonctionnalité." }, { status: 403 });
  }

  // Continuer avec la logique métier
  const body = await req.json();
  // ... traitement ...

  return NextResponse.json({ success: true });
}
