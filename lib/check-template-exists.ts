// lib/check-template-exists.ts
export function checkTemplateExists(slug: string, TEMPLATE_MAP: Record<string, any>) {
  if (!TEMPLATE_MAP[slug]) {
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard")) {
      // Alert seulement sur l’interface admin/dashboard
      // Pour éviter de polluer le log en prod côté client
      // (tu peux aussi faire un toast, ou envoyer dans un outil de log)
      // @ts-ignore-next-line
      window?.console?.warn?.(
        `[Lumin33] Le template demandé "${slug}" n’existe pas. Fallback sur "minimal".`
      );
    }
    return false;
  }
  return true;
}
