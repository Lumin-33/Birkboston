/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/cron/send-scheduled-alerts/route.ts
// Cron job to send scheduled event alerts (run every hour)
// Configure in Vercel: 0 * * * * (every hour)

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as Brevo from "@getbrevo/brevo";
import { generateEventAlertHTML, generateEventAlertText } from "@/lib/email/templates/event-alert";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  try {
    // Verify cron secret (Vercel Cron sends this header)
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();

    // Fetch scheduled alerts that should be sent now
    const { data: scheduledAlerts, error: alertsError } = await supabase
      .from("scheduled_event_alerts")
      .select("*")
      .lte("next_send_at", now.toISOString())
      .eq("active", true);

    if (alertsError) {
      console.error("Error fetching scheduled alerts:", alertsError);
      return NextResponse.json({ error: alertsError.message }, { status: 500 });
    }

    if (!scheduledAlerts || scheduledAlerts.length === 0) {
      return NextResponse.json({ message: "No alerts to send", sent: 0 });
    }

    // Configuration Brevo
    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    if (!BREVO_API_KEY) {
      console.error("BREVO_API_KEY manquante");
      return NextResponse.json({ error: "BREVO_API_KEY manquante" }, { status: 500 });
    }

    const api = new Brevo.TransactionalEmailsApi();
    api.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, BREVO_API_KEY);

    // Sender configuration (mêmes variables que send-email)
    const ADMIN_SENDER_EMAIL = process.env.ADMIN_SENDER_EMAIL ?? "admin@lumin33.fr";
    const ADMIN_SENDER_NAME = process.env.ADMIN_SENDER_NAME ?? "LUMIN33";

    let totalSent = 0;

    for (const alert of scheduledAlerts) {
      try {
        // Fetch leads
        let query = supabase
          .from("leads")
          .select("id, email, first_name, last_name, order_id");

        if (alert.lead_ids && Array.isArray(alert.lead_ids)) {
          query = query.in("id", alert.lead_ids);
        }

        const { data: leads, error: leadsError } = await query;

        if (leadsError || !leads || leads.length === 0) {
          console.error(`No leads found for alert ${alert.id}`);
          continue;
        }

        // Generate email content
        const emailHTML = generateEventAlertHTML({
          artistName: alert.artist_name,
          artistBio: alert.artist_bio,
          eventDate: alert.event_date,
          ticketLaunchDate: alert.ticket_launch_date,
          bannerUrl: alert.banner_url,
          artistImageUrl: alert.artist_image_url,
          eventLocation: alert.event_location,
          ticketUrl: alert.ticket_url,
        });

        const emailText = generateEventAlertText({
          artistName: alert.artist_name,
          artistBio: alert.artist_bio,
          eventDate: alert.event_date,
          ticketLaunchDate: alert.ticket_launch_date,
          bannerUrl: alert.banner_url,
          artistImageUrl: alert.artist_image_url,
          eventLocation: alert.event_location,
          ticketUrl: alert.ticket_url,
        });

        // Send to all leads
        for (const lead of leads) {
          try {
            const personalizedHTML = emailHTML
              .replace(
                /\{\{unsubscribe_url\}\}/g,
                `${process.env.NEXT_PUBLIC_BASE_URL}/unsubscribe?email=${encodeURIComponent(lead.email)}`
              )
              .replace(
                /\{\{preferences_url\}\}/g,
                `${process.env.NEXT_PUBLIC_BASE_URL}/preferences?email=${encodeURIComponent(lead.email)}`
              );

            const personalizedText = emailText
              .replace(
                /\{\{unsubscribe_url\}\}/g,
                `${process.env.NEXT_PUBLIC_BASE_URL}/unsubscribe?email=${encodeURIComponent(lead.email)}`
              )
              .replace(
                /\{\{preferences_url\}\}/g,
                `${process.env.NEXT_PUBLIC_BASE_URL}/preferences?email=${encodeURIComponent(lead.email)}`
              );

            const email = new Brevo.SendSmtpEmail();
            email.to = [{ email: lead.email, name: [lead.first_name, lead.last_name].filter(Boolean).join(" ") || undefined }];
            email.subject = `🎸 ${alert.artist_name} - Rappel événement !`;
            email.htmlContent = personalizedHTML;
            email.textContent = personalizedText;
            email.sender = { email: ADMIN_SENDER_EMAIL, name: ADMIN_SENDER_NAME };

            await api.sendTransacEmail(email);

            totalSent++;

            // Log the sent alert
            await supabase.from("event_alerts_log").insert({
              lead_id: lead.id,
              order_id: lead.order_id,
              artist_name: alert.artist_name,
              event_date: alert.event_date,
              sent_at: new Date().toISOString(),
              email: lead.email,
            });
          } catch (emailError) {
            console.error(`Failed to send to ${lead.email}:`, emailError);
          }
        }

        // Check if event has passed
        const eventDate = new Date(alert.event_date);
        if (eventDate < now) {
          // Deactivate this alert
          await supabase
            .from("scheduled_event_alerts")
            .update({ active: false })
            .eq("id", alert.id);
        } else {
          // Schedule next send (24h before we checked again)
          const nextSend = new Date(eventDate.getTime() - 24 * 60 * 60 * 1000);
          if (nextSend > now) {
            await supabase
              .from("scheduled_event_alerts")
              .update({ next_send_at: nextSend.toISOString() })
              .eq("id", alert.id);
          } else {
            // Event is less than 24h away, deactivate
            await supabase
              .from("scheduled_event_alerts")
              .update({ active: false })
              .eq("id", alert.id);
          }
        }
      } catch (alertError) {
        console.error(`Error processing alert ${alert.id}:`, alertError);
      }
    }

    return NextResponse.json({
      success: true,
      sent: totalSent,
      alertsProcessed: scheduledAlerts.length,
    });
  } catch (error: any) {
    console.error("Cron error:", error);
    return NextResponse.json(
      { error: error?.message || "Cron failed" },
      { status: 500 }
    );
  }
}
