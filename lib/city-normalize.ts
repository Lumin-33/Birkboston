// lib/city-normalize.ts
const DIACRITICS_RE = /\p{Diacritic}/gu;

const CANON_OVERRIDES: Record<string, string> = {
  "ST HERBLAIN": "Saint-Herblain",
  "SAINT HERBLAIN": "Saint-Herblain",
  "ECKBOLSHEIM": "Eckbolsheim",
  "DECINES CHARPIEU": "Décines-Charpieu",
  "DECINES-CHARPIEU": "Décines-Charpieu",
  "AMNEVILLE LES THERMES": "Amnéville",
  "LE GRAND QUEVILLY": "Le Grand-Quevilly",
  "COURNON D AUVERGNE": "Cournon-d'Auvergne",
  "AIX EN PROVENCE": "Aix-en-Provence",
  "LE MANS": "Le Mans",
  "LE HAVRE": "Le Havre",
  "ST ETIENNE": "Saint-Étienne",
  "SAINT ETIENNE": "Saint-Étienne",
  "GRENOBLE - GRENOBLE": "Grenoble",
};

function stripPostal(raw: string) {
  // supprime codes postaux partout dans la chaîne
  return raw.replace(/(^|\s)\d{4,5}(?=\s|$)/g, " ");
}
function collapseSpaces(raw: string) {
  return raw.replace(/\s+/g, " ").trim();
}
function upNoAccent(raw: string) {
  return raw.normalize("NFD").replace(DIACRITICS_RE, "").toUpperCase();
}
function titleCase(fr: string) {
  return fr
    .toLowerCase()
    .split(/([\s\-’']+)/)
    .map((w) => {
      if (/^[\s\-’']+$/.test(w)) return w;
      if (["de","du","des","d’","d'", "la","le","les","et","l’","l'"].includes(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join("")
    .replace(/\bD([’'])/g, "d$1");
}

/** Nettoie un champ "city" brut de la DB (codes postaux, tirets doublons, espaces, etc.) */
export function cleanCityField(input: string) {
  let s = String(input || "");
  s = s.replace(/[–—]/g, "-");         // tirets typographiques → "-"
  s = stripPostal(s);
  s = s.replace(/\s*-\s*/g, " - ");    // homogénéise séparateurs
  s = collapseSpaces(s);
  // si forme "VILLE - VILLE" => garde une seule
  if (/^(.+)\s-\s\1$/i.test(s)) s = s.replace(/\s-\s.+$/i, "");
  return s.trim();
}

/** Clef de matching : upper sans accents, sans ponctuation ni chiffres */
export function normKey(input: string) {
  return upNoAccent(input)
    .replace(/\d+/g, " ")
    .replace(/[^A-Z\s]/g, " ")
    .replace(/\bSTE?\b/g, " SAINTE ")
    .replace(/\bST\b/g, " SAINT ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Canonicalise pour affichage (overrides connus, sinon title-case) */
export function canonicalizeCity(input: string) {
  const raw = cleanCityField(input);
  const key = upNoAccent(raw);
  const override = CANON_OVERRIDES[key];
  if (override) return override;

  let s = upNoAccent(raw)
    .replace(/\bSTE?\b/g, " SAINTE ")
    .replace(/\bST\b/g, " SAINT ")
    .replace(/\s+/g, " ")
    .trim();

  s = titleCase(
    s
      .replace(/\bD AUVERGNE\b/, "d'Auvergne")
      .replace(/\bL ARENA\b/, "l’Arena")
      .replace(/\bLA\b/g, "La")
      .replace(/\bLE\b/g, "Le")
  );

  s = s.replace(/\s-\s/g, "-");
  return s;
}

/** Slug query-friendly pour `?city=` (ascii, tirets) */
export function slugifyCity(label: string) {
  return label
    .normalize("NFD").replace(DIACRITICS_RE, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
