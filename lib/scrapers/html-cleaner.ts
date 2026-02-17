/**
 * Nettoie une description HTML brute pour la rendre propre et lisible
 * Options:
 * - keepHTML: garde le HTML formaté (par défaut: true)
 * - stripAll: supprime tout le HTML et ne garde que le texte (false par défaut)
 */

export function cleanDescription(raw: string, options: { keepHTML?: boolean; stripAll?: boolean } = {}): string {
  const { keepHTML = true, stripAll = false } = options;

  if (!raw || typeof raw !== "string") return "";

  // Option 1: Supprimer TOUT le HTML (texte brut uniquement)
  if (stripAll) {
    return raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim()
      .replace(/\n{3,}/g, "\n\n");
  }

  // Option 2: Garder le HTML mais le nettoyer (par défaut)
  if (keepHTML) {
    return raw
      .trim()
      // Supprimer les attributs inutiles (class, style, id, data-*)
      .replace(/<(\w+)[^>]*?(class|style|id|data-[a-z-]+)="[^"]*"[^>]*?>/gi, "<$1>")
      // Normaliser les balises self-closing
      .replace(/<br\s*\/?>/gi, "<br />")
      // Supprimer les commentaires HTML
      .replace(/<!--[\s\S]*?-->/g, "")
      // Supprimer les espaces multiples
      .replace(/\s+/g, " ")
      // Décoder les entités HTML courantes
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
  }

  return raw.trim();
}

/**
 * Convertit du HTML en Markdown basique (pour affichage frontend)
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return "";

  return html
    // Headers
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
    // Paragraphes
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
    // Listes
    .replace(/<ul[^>]*>/gi, "")
    .replace(/<\/ul>/gi, "\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    // Gras/Italique
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, "**$1**")
    .replace(/<b[^>]*>(.*?)<\/b>/gi, "**$1**")
    .replace(/<em[^>]*>(.*?)<\/em>/gi, "*$1*")
    .replace(/<i[^>]*>(.*?)<\/i>/gi, "*$1*")
    // Liens
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "[$2]($1)")
    // Line breaks
    .replace(/<br\s*\/?>/gi, "\n")
    // Supprimer les balises restantes
    .replace(/<[^>]+>/g, "")
    // Nettoyer les entités HTML
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Nettoyer les lignes multiples
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
