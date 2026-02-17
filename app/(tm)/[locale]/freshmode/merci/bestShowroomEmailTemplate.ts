/**
 * Template d'email de confirmation pour Freshmode (Fashion Accessories)
 * Adapté pour les accessoires de mode (chaussures, sacs, etc.)
 */

interface EmailLine {
  label: string;
  unitPrice: number;
  qty: number;
  size?: string;
  color?: string;
  image_url?: string;
}

interface OrderConfirmationEmailProps {
  orderId: string;
  customerName: string;
  toEmail: string;
  products: EmailLine[];
  totalAmount: number;
  shopName: string;
  shopDomain: string;
  shopLogo?: string;
  publicUrl: string;
  locale: string;
  address?: string;
  city?: string;
  zip?: string;
  country?: string;
}

export function renderFreshmodeOrderConfirmationEmail({
  orderId,
  customerName,
  toEmail,
  products,
  totalAmount,
  shopName = 'Freshmode',
  shopDomain = 'freshmode-paris.com',
  shopLogo = 'https://freshmode-paris.com/logo.svg',
  publicUrl,
  locale = 'fr',
  address,
  city,
  zip,
  country,
}: OrderConfirmationEmailProps): string {
  const displayAddress = [address, zip, city, country].filter(Boolean).join('<br>') || '—';
  const displayDate = new Date().toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const productRows = products
    .map(
      (product) => `
    <tr>
      <td style="padding: 16px; border-bottom: 1px solid #e5e7eb;">
        <p style="margin: 0 0 8px 0; font-weight: 600; color: #111827; font-size: 16px;">
          ${product.label || 'Article'}
        </p>
        <div style="font-size: 13px; color: #6b7280; space-y: 4px;">
          ${product.size ? `<p style="margin: 0;">Taille: ${product.size}</p>` : ''}
          ${product.color ? `<p style="margin: 0;">Couleur: ${product.color}</p>` : ''}
        </div>
      </td>
      <td style="padding: 16px; border-bottom: 1px solid #e5e7eb; text-align: center;">
        <p style="margin: 0; color: #6b7280;">${product.qty}</p>
      </td>
      <td style="padding: 16px; border-bottom: 1px solid #e5e7eb; text-align: right;">
        <p style="margin: 0; color: #6b7280;">${(product.unitPrice).toFixed(2)}€</p>
      </td>
      <td style="padding: 16px; border-bottom: 1px solid #e5e7eb; text-align: right;">
        <p style="margin: 0; font-weight: 600; color: #1f2937;">${(product.unitPrice * product.qty).toFixed(2)}€</p>
      </td>
    </tr>
  `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background-color: #f9fafb; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
      .header { background: linear-gradient(135deg, #6b21a8 0%, #9333ea 100%); color: white; padding: 40px 20px; text-align: center; }
      .header-logo { margin-bottom: 20px; }
      .header-logo img { max-height: 40px; }
      .header h1 { margin: 0; font-size: 32px; font-weight: 700; }
      .header p { margin: 8px 0 0 0; font-size: 16px; opacity: 0.9; }
      .content { padding: 40px 30px; }
      .section { margin-bottom: 32px; }
      .section-title { font-size: 20px; font-weight: 600; color: #111827; margin: 0 0 16px 0; }
      .order-info { background-color: #f3f4f6; border-left: 4px solid #6b21a8; padding: 16px; border-radius: 4px; margin-bottom: 24px; }
      .order-info-row { display: flex; justify-content: space-between; padding: 8px 0; }
      .order-info-label { font-weight: 600; color: #6b7280; }
      .order-info-value { color: #111827; font-weight: 600; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      table th { background-color: #f3f4f6; padding: 12px; text-align: left; font-weight: 600; color: #6b7280; font-size: 13px; }
      .address-box { background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; border-radius: 6px; font-size: 14px; color: #374151; line-height: 1.6; }
      .total-row { display: flex; justify-content: space-between; align-items: center; padding: 16px 0; border-top: 2px solid #e5e7eb; margin-top: 16px; }
      .total-label { font-size: 16px; font-weight: 600; color: #111827; }
      .total-amount { font-size: 28px; font-weight: 700; color: #6b21a8; }
      .cta-button { background-color: #6b21a8; color: white; padding: 12px 32px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block; margin-top: 16px; }
      .cta-button:hover { background-color: #581c87; }
      .footer { background-color: #f9fafb; padding: 32px 30px; text-align: center; font-size: 13px; color: #6b7280; border-top: 1px solid #e5e7eb; }
      .footer-links { margin-top: 16px; }
      .footer-links a { color: #6b21a8; text-decoration: none; margin: 0 12px; }
      .success-icon { font-size: 48px; margin-bottom: 12px; }
    </style>
  </head>
  <body>
    <div class="container">
      <!-- Header -->
      <div class="header">
        <div class="header-logo">
          <img src="${shopLogo}" alt="${shopName}" style="max-height: 40px;">
        </div>
        <h1>✓ Commande confirmée</h1>
        <p>Votre paiement a bien été reçu</p>
      </div>

      <!-- Content -->
      <div class="content">
        <!-- Greeting -->
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #111827;">
          Bonjour ${customerName || 'Client'},
        </p>
        <p style="margin: 0 0 24px 0; font-size: 14px; color: #6b7280; line-height: 1.6;">
          Merci pour votre commande chez <strong>${shopName}</strong>! Voici les détails de votre achat.
        </p>

        <!-- Order Summary -->
        <div class="section">
          <div class="order-info">
            <div class="order-info-row">
              <span class="order-info-label">Numéro de commande:</span>
              <span class="order-info-value" style="font-family: monospace;">#${orderId}</span>
            </div>
            <div class="order-info-row">
              <span class="order-info-label">Date:</span>
              <span class="order-info-value">${displayDate}</span>
            </div>
            <div class="order-info-row">
              <span class="order-info-label">Email:</span>
              <span class="order-info-value">${toEmail}</span>
            </div>
          </div>
        </div>

        <!-- Products Table -->
        <div class="section">
          <h2 class="section-title">Vos articles</h2>
          <table>
            <thead>
              <tr>
                <th style="text-align: left;">Article</th>
                <th style="text-align: center;">Quantité</th>
                <th style="text-align: right;">Prix unitaire</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${productRows}
            </tbody>
          </table>

          <!-- Total -->
          <div class="total-row">
            <span class="total-label">Montant total :</span>
            <span class="total-amount">${totalAmount.toFixed(2)}€</span>
          </div>
        </div>

        <!-- Shipping Address -->
        ${displayAddress && displayAddress !== '—'
      ? `
        <div class="section">
          <h2 class="section-title">Adresse de livraison</h2>
          <div class="address-box">
            ${displayAddress}
          </div>
        </div>
        `
      : ''
    }

        <!-- Next Steps -->
        <div class="section">
          <h2 class="section-title">Prochaines étapes</h2>
          <ul style="margin: 0; padding: 0 0 0 20px; color: #374151; line-height: 1.8;">
            <li>Nous préparerons votre colis pour l'expédition</li>
            <li>Vous recevrez un numéro de suivi par e-mail</li>
            <li>Consultez nos conditions de retour en cas de besoin</li>
          </ul>
        </div>

        <!-- CTA -->
        <div style="text-align: center; margin: 32px 0;">
          <a href="${publicUrl}/${locale}/freshmode/home" class="cta-button">
            Continuer vos achats
          </a>
        </div>

        <!-- Support Message -->
        <p style="margin: 32px 0 0 0; padding-top: 24px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280; text-align: center;">
          Des questions? Consultez notre <a href="${publicUrl}/${locale}/freshmode/faq" style="color: #6b21a8; text-decoration: none;">FAQ</a> ou <a href="${publicUrl}/${locale}/freshmode/contact" style="color: #6b21a8; text-decoration: none;">contactez-nous</a>.
        </p>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p style="margin: 0;">© ${new Date().getFullYear()} ${shopName}. Tous droits réservés.</p>
        <p style="margin: 8px 0 0 0; font-size: 12px;">
          ${shopDomain} | <a href="${publicUrl}/${locale}/freshmode/privacy" style="color: #6b21a8; text-decoration: none;">Politique de confidentialité</a>
        </p>
      </div>
    </div>
  </body>
</html>
  `;
}
