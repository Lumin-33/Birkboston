// lib/config/brand.ts
// Centralized brand configuration with safe fallbacks that work on both server and client

// IMPORTANT: Do NOT alias process.env at module scope in client bundles.
// Always access env variables directly so Next can inline NEXT_PUBLIC_* values.

const isServer = typeof window === "undefined";

const pick = (a?: string, b?: string, c?: string) => a || b || c || "";

// lib/config/brand.ts
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME || "Ma Boutique";
export const BRAND_SLUG = process.env.NEXT_PUBLIC_BRAND_SLUG || "boutique";
export const PRIMARY_COLOR = process.env.NEXT_PUBLIC_PRIMARY_COLOR || "#000000";
export const SECONDARY_COLOR = process.env.NEXT_PUBLIC_SECONDARY_COLOR || "#ffffff";
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_TEMPLATE_TICKETMASTER || "";


export const BRAND = {
	// Prefer private env on the server, otherwise fall back to NEXT_PUBLIC_ (which Next inlines) then default
	name:
		(isServer ? process.env.BRAND_NAME : undefined) ||
		process.env.NEXT_PUBLIC_BRAND_NAME ||
		"Go Arena Pass",

	domain:
		(isServer ? process.env.BRAND_DOMAIN : undefined) ||
		process.env.NEXT_PUBLIC_BRAND_DOMAIN ||
		"acces-concert.fr",

	logoUrl:
		(isServer ? process.env.BRAND_LOGO_URL : undefined) ||
		(isServer ? process.env.BRAND_DOMAIN : undefined)
			? `https://${(process.env.BRAND_DOMAIN as string)}/logo-acces-concert.svg`
			: process.env.NEXT_PUBLIC_BRAND_LOGO_URL || "",

	logoPath:
		(isServer ? process.env.BRAND_LOGO_PATH : undefined) ||
		process.env.NEXT_PUBLIC_BRAND_LOGO_PATH ||
		"/logo-acces-concert.svg",

	// Dedicated email logo URL (absolute). Many email clients (e.g., Outlook) don't render SVG reliably.
	// Set BRAND_EMAIL_LOGO_URL or NEXT_PUBLIC_BRAND_EMAIL_LOGO_URL to a PNG for broad compatibility.
	emailLogoUrl:
		(isServer ? process.env.BRAND_EMAIL_LOGO_URL : undefined) ||
		process.env.NEXT_PUBLIC_BRAND_EMAIL_LOGO_URL ||
		"https://www.acces-concert.fr/logo-acces-concert.svg",

	// Colors: private first on server, then NEXT_PUBLIC_ (inlined on client), then hard-coded defaults
	primaryColor: pick(
		isServer ? process.env.BRAND_PRIMARY_COLOR : undefined,
		process.env.NEXT_PUBLIC_BRAND_PRIMARY,
		"#026CDF"
	),
	primaryHoverColor: pick(
		isServer ? process.env.BRAND_PRIMARY_HOVER_COLOR : undefined,
		process.env.NEXT_PUBLIC_BRAND_PRIMARY_HOVER,
		"#0258B3"
	),
	secondaryColor: pick(
		isServer ? process.env.BRAND_SECONDARY_COLOR : undefined,
		process.env.NEXT_PUBLIC_BRAND_SECONDARY,
		"#059669"
	),

	// Email sender (server-only secret, with sensible default)
	emailSender:
		(isServer ? process.env.BRAND_EMAIL_SENDER : undefined) ||
		process.env.NEXT_PUBLIC_BRAND_EMAIL_SENDER ||
		"emailservices@acces-concert.fr",

	// Tracking namespace
	facebookNamespace:
		((isServer ? process.env.BRAND_FB_NAMESPACE : undefined) ||
			process.env.NEXT_PUBLIC_FACEBOOK_NAMESPACE ||
			"acces-concert") as string,

	// Routing/shop slug
	shopSlug:
		((isServer ? process.env.BRAND_SHOP_SLUG : undefined) ||
			process.env.NEXT_PUBLIC_TM_SHOP_SLUG ||
			"acces-concert") as string,
};

export default BRAND;

