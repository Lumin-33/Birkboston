/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/send-email/route.ts
import { NextResponse } from "next/server";
import sanitizeHtml from "sanitize-html";
import * as Brevo from "@getbrevo/brevo";
import supabase from "@/lib/supabase/service-client";
import { verifyEmailJwt } from "@/lib/auth/verifyEmailJwt";
import { checkRateLimit } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Sender = { name?: string; email: string };
type To =
  | string
  | { email: string; name?: string }
  | Array<string | { email: string; name?: string }>;

function normalizeTo(to: To): Array<{ email: string; name?: string }> {
  if (Array.isArray(to)) {
    return to.map((r) =>
      typeof r === "string" ? { email: r } : { email: r.email, name: r.name }
    );
  }
  return typeof to === "string" ? [{ email: to }] : [{ email: to.email, name: to.name }];
}

function cleanHost(v?: string | null) {
  return (v || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

function isValidEmail(v?: string | null) {
  const s = (v || "").trim();
  return !!s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export async function POST(req: Request) {
  try {
    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    const SEND_EMAIL_SECRET = process.env.SEND_EMAIL_SECRET;

    if (!BREVO_API_KEY) {
      return NextResponse.json({ error: "BREVO_API_KEY missing" }, { status: 500 });
    }

    // ────────────────────────────────
    // Auth (secret ou JWT)
    // ────────────────────────────────
    const incomingSecret = req.headers.get("x-send-email-secret");
    const authHeader = req.headers.get("authorization");
    let authenticated = false;
    let jwtClaims: any = null;

    if (SEND_EMAIL_SECRET && incomingSecret === SEND_EMAIL_SECRET) {
      authenticated = true;
    } else if (authHeader?.toLowerCase().startsWith("bearer ")) {
      try {
        const token = authHeader.replace(/^Bearer\s+/i, "");
        jwtClaims = await verifyEmailJwt(token);
        if (["system", "service", "shop"].includes(jwtClaims?.role)) authenticated = true;
      } catch {
        return NextResponse.json({ error: "Unauthorized token" }, { status: 401 });
      }
    }

    if (!authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ────────────────────────────────
    // Payload
    // ────────────────────────────────
    const payload = await req.json();
    const {
      to,
      subject,
      htmlContent,
      textContent,
      sender, // ancien format: {email,name}
      senderEmail, // nouveau format (envoyé par sendTransactionalEmail)
      senderName,  // nouveau format
      replyTo,
    } = payload;

    if (!to || !subject) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // ────────────────────────────────
    // Nettoyage HTML
    // ────────────────────────────────
    const cleanHtml = sanitizeHtml(htmlContent || "", {
      allowedTags: (sanitizeHtml.defaults.allowedTags || []).concat([
        "img",
        "table",
        "tr",
        "td",
        "th",
        "thead",
        "tbody",
        "span",
        "div",
        "b",
        "strong",
        "i",
        "em",
        "ul",
        "ol",
        "li",
        "br",
        "hr",
      ]),
      allowedAttributes: {
        a: ["href", "target", "rel"],
        img: ["src", "alt", "width", "height"],
        "*": ["style"],
      },
    });

    // ────────────────────────────────
    // Rate limit
    // ────────────────────────────────
    const shopHeaderRaw = req.headers.get("x-shop") || "default";
    const shopHeader = cleanHost(shopHeaderRaw); // ex: "acces-concert" ou "dashboard"

    try {
      const clientIp = req.headers.get("x-forwarded-for") || "unknown";
      const rlKey =
        jwtClaims?.role === "shop" && jwtClaims.shop
          ? `shop:${cleanHost(jwtClaims.shop)}`
          : `ip:${clientIp}`;
      const rl = await checkRateLimit(rlKey);
      if (!rl.success) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }
    } catch (e) {
      console.warn("⚠️ Rate limit check failed:", e);
    }

    // ────────────────────────────────
    // Sender resolution (✅ PATCH IMPORTANT)
    // ────────────────────────────────
    const DASHBOARD_SHOP_SLUG = "dashboard";
    const ADMIN_SENDER_EMAIL = process.env.ADMIN_SENDER_EMAIL ?? "admin@lumin33.fr";
    const ADMIN_SENDER_NAME = process.env.ADMIN_SENDER_NAME ?? "LUMIN33";

    // 1) on accepte sender (objet) OU senderEmail/senderName
    const requestedSenderEmail: string | null =
      (typeof sender?.email === "string" ? sender.email : null) ||
      (typeof senderEmail === "string" ? senderEmail : null);

    const requestedSenderName: string | null =
      (typeof sender?.name === "string" ? sender.name : null) ||
      (typeof senderName === "string" ? senderName : null);

    // 2) dashboard => force admin@lumin33.fr (sauf si sender explicite valide)
    const isDashboard = shopHeader === DASHBOARD_SHOP_SLUG;

    const finalSenderEmail = isValidEmail(requestedSenderEmail)
      ? requestedSenderEmail!.trim()
      : isDashboard
      ? ADMIN_SENDER_EMAIL
      : process.env.BREVO_SENDER_EMAIL || "services@acces-concert.fr";

    const finalSenderName = (requestedSenderName || "").trim()
      ? requestedSenderName!.trim()
      : isDashboard
      ? ADMIN_SENDER_NAME
      : process.env.BREVO_SENDER_NAME || "acces-concert";

    // ────────────────────────────────
    // Envoi via Brevo
    // ────────────────────────────────
    const api = new Brevo.TransactionalEmailsApi();
    api.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, BREVO_API_KEY);

    const recipients = normalizeTo(to);
    const recipientEmails = recipients.map((r) => r.email.toLowerCase());

    const email = new Brevo.SendSmtpEmail();
    email.to = recipients;
    email.subject = subject;
    email.htmlContent = cleanHtml;
    if (textContent) email.textContent = textContent;

    // ✅ Sender corrigé
    email.sender = {
      name: finalSenderName,
      email: finalSenderEmail,
    } as Sender;

    if (replyTo?.email) email.replyTo = replyTo;

    try {
      // 🔍 anti-duplicate
      const { data: existingLog, error: logError } = await supabase
        .from("email_logs")
        .select("*")
        .in("status", ["sent"])
        .contains("recipients", [{ email: recipientEmails[0] }])
        .eq("subject", subject)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (logError) {
        console.warn("⚠️ Vérif email_logs échouée:", logError.message);
      }

      if (existingLog) {
        console.log(
          `⚠️ Email déjà envoyé à ${recipientEmails.join(", ")} pour le sujet "${subject}" → envoi bloqué.`
        );
        return NextResponse.json({ skipped: true, reason: "already_sent" });
      }

      const response = await api.sendTransacEmail(email);
      console.log("✅ Email envoyé →", recipientEmails.join(", "));
      console.log("✉️ Sender utilisé →", email.sender);

      await supabase.from("email_logs").insert({
        shop_id: shopHeader === "default" ? null : shopHeader, // (on garde ta logique)
        recipients,
        subject,
        sender: email.sender,
        provider: "brevo",
        status: "sent",
        created_at: new Date().toISOString(),
      });

      return NextResponse.json({ success: true, response });
    } catch (err: any) {
      console.error("❌ send-email error:", err);
      return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
  } catch (err: any) {
    console.error("❌ Global send-email error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
