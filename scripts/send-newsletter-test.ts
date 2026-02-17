// scripts/send-newsletter-test.ts
import 'dotenv/config'; // Charge le .env AVANT tout le reste
import { generateNewsletterPromoEmail } from '../lib/email/templates/newsletter-promo';
import * as Brevo from '@getbrevo/brevo';

// Debug temporaire : affiche la clé utilisée (tu peux retirer ensuite)
console.log('BREVO_API_KEY:', process.env.BREVO_API_KEY);

const apiInstance = new Brevo.TransactionalEmailsApi();
apiInstance.setApiKey(
  Brevo.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY!
);

async function main() {
  // Lead de test
  const testLead = {
    email: 'elodie.albertini@hotmail.fr',
    first_name: 'Elodie'
  };

  const htmlContent = generateNewsletterPromoEmail({
    firstName: testLead.first_name,
    shopName: 'Freshmode',
    shopDomain: 'freshmode.fr',
  });

  const subject = '-70 % jusqu’au 19 juillet : C’est maintenant ou jamais !';

  const email = new Brevo.SendSmtpEmail();
  email.to = [{ email: testLead.email, name: testLead.first_name }];
  email.subject = subject;
  email.htmlContent = htmlContent;
  email.sender = {
    name: 'Freshmode',
    email: 'contact@freshmode.fr',
  };

  try {
    const response = await apiInstance.sendTransacEmail(email);
    console.log('✅ Test envoyé à', testLead.email, response);
  } catch (error) {
    console.error('❌ Brevo email error:', error);
  }
}

main().then(() => {
  console.log('Test terminé ! Vérifie ta boîte mail 😉');
});
