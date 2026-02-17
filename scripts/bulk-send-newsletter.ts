//scripts/bulk-send-newsletter.ts
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { generateNewsletterPromoEmail } from '../lib/email/templates/newsletter-promo';
import * as Brevo from '@getbrevo/brevo';
import fs from 'fs';
import path from 'path';

const LOG_PATH = path.join(process.cwd(), 'logs', 'newsletter-mass-log.csv');

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function appendLog(
  params: { email: string; first_name: string; status: string; errorMsg?: string }
) {
  const { email, first_name, status, errorMsg } = params;
  const ts = new Date().toISOString();
  const row = `"${email}","${first_name}","${status}","${errorMsg || ""}","${ts}"\n`;
  fs.appendFileSync(LOG_PATH, row);
}

function ensureLogHeader() {
  if (!fs.existsSync(LOG_PATH)) {
    fs.writeFileSync(LOG_PATH, '"email","first_name","status","error","timestamp"\n');
  }
}

const supabase = createClient(
  process.env.SUPABASE_URL_MYGOOSE!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_MYGOOSE!
);

const apiInstance = new Brevo.TransactionalEmailsApi();
apiInstance.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY!);

async function main() {
  const { data: leads, error } = await supabase
    .from('checkout_leads')
    .select('email, first_name')
    .not('email', 'is', null)
    .neq('email', '');

  if (error) {
    console.error('Erreur récupération leads:', error);
    process.exit(1);
  }

  if (!leads || !leads.length) {
    console.error('Aucun lead trouvé');
    process.exit(0);
  }

  ensureLogHeader();
  let sent = 0, errors = 0;

  for (const lead of leads) {
    const htmlContent = generateNewsletterPromoEmail({
      firstName: lead.first_name || '',
      shopName: 'Freshmode',
      shopDomain: 'freshmode.fr',
    });

    const subject = '-70 % jusqu’au 19 juillet : C’est maintenant ou jamais !';
    let status = 'OK', errorMsg = '';

    // **Envoi avec nouvelle lib, comme dans ton test**
    const email = new Brevo.SendSmtpEmail();
    email.to = [{ email: lead.email, name: lead.first_name || '' }];
    email.subject = subject;
    email.htmlContent = htmlContent;
    email.sender = { name: 'Freshmode', email: 'contact@freshmode.fr' };

    try {
      await apiInstance.sendTransacEmail(email);
      console.log(`✅ Envoyé à ${lead.email}`);
      sent++;
    } catch (err) {
      status = 'KO';
      errors++;
      if (err instanceof Error) {
        errorMsg = err.message;
        console.error(`❌ Erreur envoi à ${lead.email}:`, err.message);
      } else {
        errorMsg = JSON.stringify(err);
        console.error(`❌ Erreur envoi à ${lead.email}:`, err);
      }
    }
    appendLog({ email: lead.email, first_name: lead.first_name || '', status, errorMsg });
    await sleep(1200); // Evite les rate limits
  }

  console.log(`\nCampagne terminée ! ${sent} envoyés, ${errors} erreurs. (cf. logs/newsletter-mass-log.csv)\n`);
}

main();
