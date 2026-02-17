//lib/utils.ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 1. Mapping des préfixes par boutique
export const SHOP_ID_PREFIXES: Record<string, string> = {
  freshmode: "BSR",
  // Ajoute d’autres boutiques ici
};

// 2. Fonction pour récupérer le préfixe (fallback 3 premières lettres uppercase)
export function getShopOrderPrefix(shopDomainOrId: string): string {
  if (!shopDomainOrId) return "SHO";
  return SHOP_ID_PREFIXES[shopDomainOrId.toLowerCase()] || shopDomainOrId.toUpperCase().slice(0, 3);
}

// 3. Générateur d’orderId court
export function generateShortOrderId() {
  return Math.random().toString(36).substr(2, 6).toUpperCase();
}

// Helper ultime
export function generatePrefixedOrderId(shopDomainOrId?: string) {
  return `${getShopOrderPrefix(shopDomainOrId ?? "")}-${generateShortOrderId()}`;
}

/**
 * Nettoie les URLs d'images, notamment pour Nike où certains paramètres de transformation
 * (comme les layers u_...) provoquent des erreurs 400.
 */
export function sanitizeImageUrl(url: string | null | undefined): string {
  if (!url) return "/placeholder.png";
  if (url.includes("static.nike.com")) {
    // Supprime la partie "u_..." (layer/underlay) qui cause des erreurs 400
    // On gère les différents cas de placement de la virgule
    let sanitized = url;

    // Cas 1: ,u_... au milieu ou à la fin d'une liste de paramètres
    sanitized = sanitized.replace(/,u_[^/]+/, "");

    // Cas 2: u_... au début d'une liste (ex: /u_...,f_auto/)
    sanitized = sanitized.replace(/\/u_[^/]+,/, "/");

    // Cas 3: u_... seul paramètre (ex: /u_.../)
    sanitized = sanitized.replace(/\/u_[^/]+\//, "/");

    return sanitized;
  }
  return url;
}
