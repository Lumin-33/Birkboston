// lib/email/templates/tm/TMEmailLayout.ts
// Layout générique "Ticketmaster style" pour emails (compatible Gmail/Outlook)
// - width 600px, tables, styles inline
// - header bleu #026CDF, carte blanche, typographie système

export type TMLayoutOpts = {
  title: string;                // <title> et préheader optionnel
  previewText?: string;         // texte de preview (Gmail)
  publicUrl: string;            // ex: https://acces-concert.fr
  brand?: { name?: string; logoUrl?: string }; // logo dans le header
  bodyHtml: string;             // contenu central (déjà en <table> ou <div>)
  trackingPixelUrl?: string;    // optionnel
};

export function TMEmailLayout(opts: TMLayoutOpts) {
  const {
    title,
    previewText = "",
    publicUrl,
    brand = { name: "acces-concert", logoUrl: absUrl(publicUrl, "/logo-acces-concert.svg") },
    bodyHtml,
    trackingPixelUrl,
  } = opts;

  // Texte invisible pour la preview (preheader)
  const preview = previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;line-height:0;">
         ${escapeHtml(previewText)}
       </div>`
    : "";

  return `
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;-webkit-text-size-adjust:100%;text-size-adjust:100%;font-family:Helvetica,Arial,sans-serif;color:#262626;">
  ${preview}
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f3f4f6;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <!-- Wrapper 600 -->
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;">
          <!-- Header bleu -->
          <tr>
            <td style="background:#026CDF;border-radius:8px 8px 0 0;padding:22px 24px 14px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <img src="${brand.logoUrl}" alt="${brand.name || "acces-concert"}" width="160" style="display:block;border:0;outline:none;text-decoration:none;height:auto;line-height:1;">
                  </td>
                  <td align="right" valign="middle" style="font-size:12px;color:#E6F0FF;opacity:.9;white-space:nowrap;">
                    <a href="${absUrl(publicUrl)}" style="color:#E6F0FF;text-decoration:none;">Aller sur le site</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Carte blanche -->
          <tr>
            <td style="background:#ffffff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;">
              ${bodyHtml}
            </td>
          </tr>
        </table>

        <!-- Pixel tracking (facultatif) -->
        ${trackingPixelUrl ? `<img src="${trackingPixelUrl}" width="1" height="1" alt="" style="display:block;border:0;outline:none;margin:0;"/>` : ""}
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function absUrl(base: string, path = "") {
  const b = (base || "").replace(/\/+$/, "");
  if (!path) return b || "";
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

function escapeHtml(s: string) {
  return (s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
