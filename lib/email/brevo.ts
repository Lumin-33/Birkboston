// lib/email/brevo.ts

type SendOpts = {
  sender?: { email?: string; name?: string };
  tag?: string;
  text?: string; // texte explicite (sinon fallback auto depuis le HTML)
};

// Petit fallback HTML -> texte pour satisfaire Brevo si on n’envoie pas de text
function htmlToText(html: string): string {
  return (html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/(h\d|li|tr|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Envoi via API v3 Brevo (sans SDK) */
export async function sendWithBrevo(
  to: string,
  subject: string,
  html: string,
  opts: SendOpts = {}
): Promise<string | undefined> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error("BREVO_NOT_CONFIGURED");

  const senderEmail =
    opts.sender?.email || process.env.BREVO_SENDER_EMAIL || "emailservices@acces-concert.fr";
  const senderName =
    opts.sender?.name || process.env.BREVO_SENDER_NAME || "AccessConcerts";

  const text = (opts.text && opts.text.trim()) || htmlToText(html);

  const body = {
    sender: { email: senderEmail, name: senderName },
    to: [{ email: to }],
    subject,
    htmlContent: `<html><body>${html}</body></html>`,
    textContent: text, // <-- toujours non-vide
    tags: [opts.tag || process.env.BREVO_TAG || "checkup"],
    headers: { "X-Mailtag": "checkup-links" },
  };

  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const err = await r.text().catch(() => "");
    throw new Error(`BREVO_SEND_FAILED ${r.status} ${r.statusText} ${err}`);
  }
  const json = await r.json().catch(() => null);
  return json?.messageId as string | undefined;
}
