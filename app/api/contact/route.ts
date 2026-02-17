// app/api/contact/route.ts
import { NextRequest, NextResponse } from 'next/server';
import * as Brevo from '@getbrevo/brevo';
import supabase from '@/lib/supabase/service-client';
import sanitizeHtml from 'sanitize-html';
import { checkRateLimit } from '@/lib/proxy';

function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function truncate(str: string, max: number) {
  if (typeof str !== 'string') return '';
  return str.length > max ? str.slice(0, max) : str;
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, message } = await req.json();

    // Basic validation
    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Champs obligatoires manquants.' }, { status: 400 });
    }
    if (!isValidEmail(String(email))) {
      return NextResponse.json({ error: 'Email invalide.' }, { status: 400 });
    }

    // Rate limit per IP (fail-open if backend unavailable)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
    const rl = await checkRateLimit(`contact:${ip}`);
    if (!rl.success) {
      return NextResponse.json({ error: 'Trop de requêtes, réessayez plus tard.' }, { status: 429 });
    }

    // Tu peux personnaliser le destinataire ici
    const to = 'emailservices@freshmode.fr';
    const subject = 'Nouveau message client';

    // Sanitize and limit inputs
    const safeName = sanitizeHtml(truncate(String(name), 200), { allowedTags: [], allowedAttributes: {} });
    const safeEmail = sanitizeHtml(truncate(String(email), 200), { allowedTags: [], allowedAttributes: {} });
    const safeMessage = sanitizeHtml(truncate(String(message), 5000), {
      allowedTags: ['b', 'i', 'em', 'strong', 'br', 'p', 'ul', 'ol', 'li'],
      allowedAttributes: {},
      allowedSchemes: ['http', 'https', 'mailto'],
      disallowedTagsMode: 'discard',
    }).replace(/\n/g, '<br/>');

    // Génère le contenu HTML du mail (sanitized)
    const htmlContent = `
      <h2>Formulaire de contact solena-paris</h2>
      <p><b>Nom :</b> ${safeName}</p>
      <p><b>Email :</b> ${safeEmail}</p>
      <p><b>Message :</b><br/>${safeMessage}</p>
    `;

    // Optionnel : récupérer l'expéditeur en base (ici, on utilise les mêmes valeurs que send-email)
    const shop = req.headers.get('x-shop') || 'default';

    const { data: shopData } = await supabase
      .from('shops')
      .select('sender_name, sender_email')
      .eq('slug', shop)
      .single();

    const apiInstance = new Brevo.TransactionalEmailsApi();
    apiInstance.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY!);

    const brevoEmail = new Brevo.SendSmtpEmail();
    brevoEmail.to = [{ email: to }];
    brevoEmail.subject = subject;
    brevoEmail.htmlContent = htmlContent;
    // Use validated, sanitized reply-to
    brevoEmail.replyTo = { email: safeEmail, name: safeName } as any;

    // Force a trusted sender from DB or fallback; do not let client control it
    brevoEmail.sender = {
      name: shopData?.sender_name ?? 'Support solena-paris',
      email: shopData?.sender_email ?? 'noreply@solena-paris.fr',
    } as any;

    const response = await apiInstance.sendTransacEmail(brevoEmail);

    return NextResponse.json({ success: true, response });
  } catch (error) {
    console.error('❌ Brevo email error:', error);
    return NextResponse.json({ error: 'Erreur lors de l\'envoi du mail.' }, { status: 500 });
  }
}
