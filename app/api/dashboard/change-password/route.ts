// app/api/dashboard/change-password/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { currentPassword, newPassword } = await req.json();

    if (!newPassword || typeof newPassword !== "string") {
      return NextResponse.json(
        { success: false, error: "Nouveau mot de passe manquant." },
        { status: 400 }
      );
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return NextResponse.json(
        { success: false, error: "Mot de passe trop faible (8+, 1 lettre, 1 chiffre)." },
        { status: 400 }
      );
    }

    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    const { data: { user }, error: getUserError } = await supabase.auth.getUser();
    if (getUserError || !user) {
      return NextResponse.json({ success: false, error: "Non authentifié." }, { status: 401 });
    }

    // 1) Tentative directe (session valide => OK la plupart du temps)
    let { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    if (!updateErr) {
      return NextResponse.json({ success: true });
    }

    // 2) Fallback: on te redemande l'ancien mdp UNIQUEMENT si la 1ère tentative échoue
    if (!currentPassword || typeof currentPassword !== "string") {
      return NextResponse.json(
        { success: false, error: "Réauthentification requise : entre ton mot de passe actuel." },
        { status: 400 }
      );
    }

    // Vérif de l'ancien mdp via un client public, session non persistée
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const checkClient = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error: signErr } = await checkClient.auth.signInWithPassword({
      email: user.email!, // on vérifie pour l'utilisateur courant
      password: currentPassword,
    });
    if (signErr) {
      return NextResponse.json(
        { success: false, error: "Mot de passe actuel incorrect." },
        { status: 400 }
      );
    }

    // 3) Retente la mise à jour après vérif
    ({ error: updateErr } = await supabase.auth.updateUser({ password: newPassword }));
    if (updateErr) {
      return NextResponse.json(
        { success: false, error: updateErr.message || "Échec de la mise à jour." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json(
      { success: false, error: e?.message ?? "Erreur inconnue" },
      { status: 500 }
    );
  }
}
