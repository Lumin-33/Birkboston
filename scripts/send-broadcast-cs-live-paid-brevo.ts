/* eslint-disable no-console */
import 'dotenv/config';
import dayjs from 'dayjs';
import { createClient } from '@supabase/supabase-js';
import Brevo from 'sib-api-v3-sdk';

// près des autres constantes
const DEADLINE_LABEL = 'vendredi 26';


type Lead = {
  id: string;
  created_at: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  order_id: string;
  lead_human_order_id: string | null;
  status: 'paid' | 'refunded' | string;
  amount: number | string | null;
  currency: string | null;
  phone: string | null;
  last_reminder_sent_at?: string | null;
  reminders_count?: number | null;
};

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE,
  BREVO_API_KEY,
  FROM_EMAIL = 'emailservices@acces-concert.fr',
  FROM_NAME = 'acces-concert',
  REPLY_TO = 'emailservices@acces-concert.fr',
} = process.env;

const DRY_RUN = process.argv.includes('--dry-run');

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error('Missing Supabase envs'); process.exit(1);
}
if (!BREVO_API_KEY) {
  console.error('Missing BREVO_API_KEY'); process.exit(1);
}

const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// -------- Brevo init
const defaultClient = Brevo.ApiClient.instance;
const apiKeyAuth = (defaultClient as any).authentications['api-key'];
apiKeyAuth.apiKey = BREVO_API_KEY;
const brevoApi = new Brevo.TransactionalEmailsApi();

// -------- Email builders
function subject(lead: Lead) {
  const ref = lead.lead_human_order_id ? ` ${lead.lead_human_order_id}` : '';
  return `Validation téléphonique de votre commande${ref}`;
}

function html(lead: Lead) {
  const fn = lead.first_name ?? '';
  const ref = lead.lead_human_order_id ?? '';
  const amount = lead.amount ?? '';
  const currency = lead.currency ?? 'EUR';

  return `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.55;color:#111">
    <p>Bonjour ${fn || ''},</p>
    <p>Un <strong>incident technique</strong> a affecté une partie des confirmations.</p>
    <p><strong>Rassurez-vous</strong> : votre commande est bien enregistrée et payée.</p>
    <ul style="padding-left:18px">
      <li><strong>Référence :</strong> ${ref || '–'}</li>
      <li><strong>Montant :</strong> ${amount} ${currency}</li>
      <li><strong>E-mail d’achat :</strong> ${lead.email}</li>
    </ul>
    <p>Pour garantir l’envoi <strong>des bons e-tickets</strong>, nous souhaitons finaliser la validation <strong>par téléphone</strong> (2 minutes).</p>
    <p><strong>Merci de répondre</strong> à cet e-mail avec&nbsp;:</p>
    <ol style="padding-left:18px">
      <li>Votre <strong>numéro de téléphone</strong> (mobile de préférence)</li>
      <li>Vos <strong>disponibilités pour un appel</strong> <strong>cette semaine</strong> (délai&nbsp;: <strong>${DEADLINE_LABEL}</strong>)</li>
    </ol>
    <p><strong>Échéance :</strong> validation à effectuer avant <strong>${DEADLINE_LABEL}</strong>.</p>
    <p>Un membre du <strong>Service Clients</strong> vous contactera, puis nous <strong>émettrons vos e-tickets cette semaine</strong>.</p>
    <p style="margin-top:12px"><em>Si vous préférez annuler avant l’émission, nous pouvons procéder à un <strong>remboursement intégral</strong> sur simple demande.</em></p>
    <p>Encore désolés pour le désagrément et merci pour votre confiance.</p>
    <p>— acces-concerts – Service Clients<br/>${REPLY_TO}</p>
  </div>`;
}


function text(lead: Lead) {
  const fn = lead.first_name ?? '';
  const ref = lead.lead_human_order_id ?? '';
  const amount = lead.amount ?? '';
  const currency = lead.currency ?? 'EUR';

  return [
    `Bonjour ${fn},`,
    ``,
    `Un incident technique a affecté une partie des confirmations.`,
    `Rassurez-vous : votre commande est bien enregistrée et payée.`,
    ``,
    `Référence : ${ref || '–'}`,
    `Montant : ${amount} ${currency}`,
    `E-mail d’achat : ${lead.email}`,
    ``,
    `Pour garantir l’envoi des bons e-tickets, validation par téléphone (2 min).`,
    `Merci de répondre avec :`,
    `1) votre numéro de téléphone,`,
    `2) vos disponibilités pour un appel cette semaine (délai : ${DEADLINE_LABEL}).`,
    ``,
    `Échéance : validation à effectuer avant ${DEADLINE_LABEL}.`,
    `Un membre du Service Clients vous contactera et vos e-tickets partiront cette semaine.`,
    ``,
    ``,
    `— acces-concert – Service Clients`,
    `${REPLY_TO}`,
  ].join('\n');
}


// -------- Fetch + dedup
async function fetchLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from('checkout_leads')
    .select('id, created_at, email, first_name, last_name, order_id, lead_human_order_id, status, amount, currency, phone, last_reminder_sent_at, reminders_count')
    .ilike('order_id', 'cs_live%')
    .eq('status', 'paid')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const seen = new Set<string>();
  const dedup: Lead[] = [];
  for (const row of (data || []) as Lead[]) {
    const key = (row.email || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    dedup.push(row);
  }
  return dedup;
}

// -------- Send with Brevo
async function sendOne(lead: Lead) {
  const payload = new Brevo.SendSmtpEmail();

  payload.to = [
    {
      email: lead.email,
      name: [lead.first_name, lead.last_name].filter(Boolean).join(' ') || undefined,
    },
  ];
  payload.sender = { email: FROM_EMAIL!, name: FROM_NAME! };
  payload.replyTo = { email: REPLY_TO!, name: FROM_NAME! };
  payload.subject = subject(lead);
  payload.htmlContent = html(lead);
  payload.textContent = text(lead);
  payload.tags = ['acces-concerts', 'broadcast', 'cs_live', 'paid'];
  payload.headers = { 'X-Message-Ref': `cs-live-paid:${lead.id}` };

  if (DRY_RUN) {
    console.log(`[DRY] Would send to ${lead.email} (lead ${lead.id})`);
    return { messageId: 'dry-run', date: new Date().toISOString() };
  }

  return brevoApi.sendTransacEmail(payload);
}

// -------- Journalisation Supabase
async function markSent(lead: Lead) {
  const { error } = await supabase
    .from('checkout_leads')
    .update({
      last_reminder_sent_at: dayjs().toISOString(),
      reminders_count: (lead.reminders_count ?? 0) + 1,
    })
    .eq('id', lead.id);

  if (error) throw error;
}

async function main() {
  const leads = await fetchLeads();
  console.log(`Found ${leads.length} unique paid leads (cs_live%). DRY_RUN=${DRY_RUN}`);

  const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

  let sent = 0, failed = 0;
  for (const lead of leads) {
  try {
    await sendOne(lead);
    if (!DRY_RUN) {          
      await markSent(lead);
      await sleep(120);
    }
    console.log(`OK -> ${lead.email}`);
    sent++;
  } catch (e: any) {
    failed++;
    console.error(`FAIL -> ${lead.email}:`, e?.message || e);
  }
}

  console.log(`Done. Sent=${sent}, Failed=${failed}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
