/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/send-event-alert/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import pLimit from "p-limit";
import * as Brevo from "@getbrevo/brevo";
import { generateEventAlertHTML, generateEventAlertText } from "@/lib/email/templates/event-alert";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    // Verify auth (same as send-email)
    const headerSecret =
      req.headers.get("x-admin-secret") || req.headers.get("x-send-email-secret");
    const expectedSecret =
      process.env.ADMIN_ACTION_SECRET ||
      process.env.NEXT_PUBLIC_ADMIN_ACTION_SECRET ||
      process.env.SEND_EMAIL_SECRET;

    if (!expectedSecret || headerSecret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      artistName,
      artistBio,
      eventDate,
      ticketLaunchDate,
      eventLocation,
      ticketUrl,
      bannerUrl,
      artistImageUrl,
      leadIds, // "all" or array of lead IDs
      scheduleRecurring,
    } = body;

    // Validate required fields
    if (!artistName || !eventDate || !ticketLaunchDate || !bannerUrl || !artistImageUrl) {
      return NextResponse.json(
        { error: "Champs requis manquants" },
        { status: 400 }
      );
    }

    // Fetch leads (default to ALL when no selection provided) with pagination for broadcast
    const isBroadcast = leadIds === "all" || !Array.isArray(leadIds) || leadIds.length === 0;
    let leads: any[] = [];
    let leadsError: any = null;
    let totalCount = 0;

    if (isBroadcast) {
      const batchSize = 2200; // Supabase/PostgREST range size per page
      let offset = 0;
      let pages = 0;
      try {
        // Loop over pages until fewer than batchSize items returned
        // Also retrieve exact total count from DB on first call
        while (true) {
          const { data, error, count } = await supabase
            .from("checkout_leads")
            .select("id, email, first_name, last_name, order_id", { count: "exact" })
            .range(offset, offset + batchSize - 1);

          if (error) {
            leadsError = error;
            break;
          }

          if (typeof count === "number" && pages === 0) {
            totalCount = count;
          }

          if (data && data.length > 0) {
            leads.push(...data);
          }

          pages += 1;

          if (!data || data.length < batchSize) {
            break; // last page reached
          }
          offset += batchSize;
        }
      } catch (err: any) {
        leadsError = err;
      }
    } else {
      const { data, error } = await supabase
        .from("checkout_leads")
        .select("id, email, first_name, last_name, order_id")
        .in("id", leadIds);
      leads = data || [];
      leadsError = error;
      totalCount = leads.length;
    }

    if (leadsError || !leads || leads.length === 0) {
      return NextResponse.json(
        { error: "Aucun lead trouvé" },
        { status: 404 }
      );
    }

    // === VALIDATION + DÉDUPLICATION DES EMAILS ===
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // 0. Filtrer les emails invalides ou vides
    const validLeads = (leads || []).filter((lead: any) =>
      typeof lead.email === "string" && emailRegex.test(lead.email.trim().toLowerCase())
    );

    // 1. Dédupliquer les emails (garder le premier de chaque email, insensible à la casse)
    const uniqueLeads = validLeads.reduce((acc: any[], lead: any) => {
      const email = lead.email.trim().toLowerCase();
      if (!acc.find((l: any) => l.email.trim().toLowerCase() === email)) {
        acc.push(lead);
      }
      return acc;
    }, []);

    // 2. Vérifier quels emails ont déjà reçu cette alerte (même artiste + même date d'événement)
    const { data: alreadySent } = await supabase
      .from("event_alerts_log")
      .select("email")
      .eq("artist_name", artistName)
      .eq("event_date", eventDate);

    const sentEmails = new Set(
      (alreadySent || []).map((log: any) => log.email.toLowerCase())
    );

    // 3. Filtrer pour garder uniquement les emails qui n'ont pas encore reçu cette alerte
    const leadsToSend = uniqueLeads.filter(
      (lead: any) => !sentEmails.has(lead.email.toLowerCase())
    );

    if (leadsToSend.length === 0) {
      return NextResponse.json(
        { 
          error: "Tous les destinataires ont déjà reçu cette alerte",
          alreadySentCount: sentEmails.size 
        },
        { status: 400 }
      );
    }

    // Generate email HTML and text
    const emailHTML = generateEventAlertHTML({
      artistName,
      artistBio,
      eventDate,
      ticketLaunchDate,
      bannerUrl,
      artistImageUrl,
      eventLocation,
      ticketUrl,
    });

    const emailText = generateEventAlertText({
      artistName,
      artistBio,
      eventDate,
      ticketLaunchDate,
      bannerUrl,
      artistImageUrl,
      eventLocation,
      ticketUrl,
    });

    // Configuration Brevo
    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    if (!BREVO_API_KEY) {
      return NextResponse.json(
        { error: "BREVO_API_KEY manquante" },
        { status: 500 }
      );
    }

    const api = new Brevo.TransactionalEmailsApi();
    api.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, BREVO_API_KEY);

    // Sender email configuration (mêmes variables que send-email)
    const ADMIN_SENDER_EMAIL = process.env.ADMIN_SENDER_EMAIL ?? "admin@lumin33.fr";
    const ADMIN_SENDER_NAME = process.env.ADMIN_SENDER_NAME ?? "LUMIN33";

    // Send emails with controlled concurrency and retries
    const CONCURRENCY = Math.max(1, Math.min(parseInt(process.env.ADMIN_EMAIL_CONCURRENCY || "5", 10), 10));
    const MAX_RETRIES = 2;
    const BASE_RETRY_DELAY_MS = 1000;
    const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
    const isRetriable = (err: any) => {
      const status = err?.status || err?.response?.status;
      return status === 429 || (typeof status === "number" && status >= 500);
    };

    let sentCount = 0;
    const failedEmails: string[] = [];
    const logFailedEmails: string[] = [];
    const limit = pLimit(CONCURRENCY);

    const tasks = leadsToSend.map((lead: any) =>
      limit(async () => {
        let attempt = 0;
        while (attempt <= MAX_RETRIES) {
          try {
            const personalizedHTML = emailHTML
              .replace(/\{\{unsubscribe_url\}\}/g, `${process.env.NEXT_PUBLIC_BASE_URL}/unsubscribe?email=${encodeURIComponent(lead.email)}`)
              .replace(/\{\{preferences_url\}\}/g, `${process.env.NEXT_PUBLIC_BASE_URL}/preferences?email=${encodeURIComponent(lead.email)}`);

            const personalizedText = emailText
              .replace(/\{\{unsubscribe_url\}\}/g, `${process.env.NEXT_PUBLIC_BASE_URL}/unsubscribe?email=${encodeURIComponent(lead.email)}`)
              .replace(/\{\{preferences_url\}\}/g, `${process.env.NEXT_PUBLIC_BASE_URL}/preferences?email=${encodeURIComponent(lead.email)}`);

            const email = new Brevo.SendSmtpEmail();
            email.to = [{ email: lead.email, name: [lead.first_name, lead.last_name].filter(Boolean).join(" ") || undefined }];
            email.subject = `🎸 ${artistName} en concert - Ne manquez pas l'événement !`;
            email.htmlContent = personalizedHTML;
            email.textContent = personalizedText;
            email.sender = { email: ADMIN_SENDER_EMAIL, name: ADMIN_SENDER_NAME };

            await api.sendTransacEmail(email);
            sentCount++;

            // Log insert should not mark send as failed if it errors
            try {
              await supabase.from("event_alerts_log").insert({
                lead_id: lead.id,
                order_id: lead.order_id,
                artist_name: artistName,
                event_date: eventDate,
                sent_at: new Date().toISOString(),
                email: lead.email,
              });
            } catch (logErr: any) {
              console.error(`Failed to log send for ${lead.email}:`, logErr?.message || logErr);
              logFailedEmails.push(lead.email);
            }
            return; // success, stop retry loop
          } catch (err: any) {
            attempt++;
            if (attempt <= MAX_RETRIES && isRetriable(err)) {
              await sleep(BASE_RETRY_DELAY_MS * attempt);
              continue;
            }
            console.error(`Failed to send to ${lead.email} (attempt ${attempt}):`, err?.message || err);
            failedEmails.push(lead.email);
            return; // give up for this lead
          }
        }
      })
    );

    await Promise.allSettled(tasks);

    // If recurring alerts are enabled, schedule them
    if (scheduleRecurring) {
      await supabase.from("scheduled_event_alerts").insert({
        artist_name: artistName,
        artist_bio: artistBio,
        event_date: eventDate,
        ticket_launch_date: ticketLaunchDate,
        event_location: eventLocation,
        ticket_url: ticketUrl,
        banner_url: bannerUrl,
        artist_image_url: artistImageUrl,
        lead_ids: leadIds === "all" ? null : leadIds,
        next_send_at: new Date(
          new Date(eventDate).getTime() - 24 * 60 * 60 * 1000
        ).toISOString(), // 24h before event
        active: true,
      });
    }

    return NextResponse.json({
      success: true,
      sent: sentCount,
      failed: failedEmails.length,
      failedEmails: failedEmails.length > 0 ? failedEmails : undefined,
      logFailed: logFailedEmails.length > 0 ? logFailedEmails : undefined,
      skipped: sentEmails.size,
      totalLeads: leads.length,
      dbLeadCount: totalCount,
      uniqueLeads: uniqueLeads.length,
      broadcast: isBroadcast,
      concurrency: CONCURRENCY,
    });
  } catch (error: any) {
    console.error("Event alert error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
