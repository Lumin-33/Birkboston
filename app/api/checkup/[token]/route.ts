import { NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { token: string };

export async function GET(_req: Request, ctx: { params: Promise<Params> }) {
  const { token } = await ctx.params;
  const { data: link, error } = await supabase
    .from("checkup_links" as any)
    .select("email, amount, currency, used_at, expires_at")
    .eq("token", token)
    .maybeSingle();

  const expired = link?.expires_at ? new Date(link.expires_at).getTime() < Date.now() : false;
  const alreadyUsed = !!link?.used_at;

  const html = `<!doctype html><html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Activation de votre avoir</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#0b0b0b;color:#fafafa;display:grid;place-items:center;min-height:100vh;margin:0}
.card{max-width:680px;padding:28px;border-radius:16px;background:#151515;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.muted{opacity:.8} button{padding:12px 18px;border-radius:10px;border:0;background:#fff;color:#111;font-weight:600;cursor:pointer}
button[disabled]{opacity:.5;cursor:not-allowed} a{color:#9dd1ff}
</style></head><body>
<div class="card">
  <h1>Activation de votre avoir</h1>
  ${
    error
      ? `<p class="muted">Une erreur est survenue. Réessayez plus tard.</p>`
      : !link
      ? `<p class="muted">Lien invalide ou introuvable.</p>`
      : expired
      ? `<p class="muted">Ce lien a expiré. Contactez-nous pour recevoir un nouveau lien.</p>`
      : alreadyUsed
      ? `<p class="muted">Ce lien a déjà été validé. Si vous n'avez rien reçu, contactez le support.</p>`
      : `<p>Un avoir de <strong>${Number(link.amount || 0).toFixed(2)} ${link.currency || "EUR"}</strong> est disponible pour <strong>${link.email}</strong>.</p>`
  }
  <div style="margin-top:16px">
    <button id="btn" ${!link || expired || alreadyUsed ? "disabled" : ""}>Activer mon avoir</button>
  </div>
  <p class="muted" style="margin-top:14px"><small>Accès Concerts</small></p>
</div>
<script>
const btn=document.getElementById('btn');
btn?.addEventListener('click', async () => {
  btn.disabled = true;
  try{
    const resp = await fetch('/api/checkup/resolve', {
      method:'POST',
      headers:{'content-type':'application/json'},
      body: JSON.stringify({ token: ${JSON.stringify(token)} })
    });
    const data = await resp.json().catch(()=> ({}));
    if (data?.redirect) location.replace(data.redirect);
    else if (!resp.ok) alert(data?.error || 'Une erreur est survenue.');
  }catch(e){ alert('Impossible pour le moment, réessayez plus tard.'); }
  finally{ btn.disabled=false; }
});
</script>
</body></html>`;

  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
