// lib/fonts.ts
// import { Montserrat } from "next/font/google";

/**
 * Montserrat pour toute l'UI (font-sans)
 * NB: on exporte sous le nom "inter" pour conserver les imports existants.
 */
// export const inter = Montserrat({
//   subsets: ["latin"],
//   weight: ["300", "400", "600", "700"],
//   display: "swap",
//   variable: "--font-sans",
//   fallback: ["system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
// });

/**
 * Montserrat pour les titres / branding (font-brand)
 */
// export const montserrat = Montserrat({
//   subsets: ["latin"],
//   weight: ["300", "400", "600", "700"],
//   display: "swap",
//   variable: "--font-brand",
//   fallback: ["system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
// });

// lib/fonts.ts

/**
 * Font par défaut : sans-serif système (Helvetica Neue / Arial)
 * Comme sur mygoosefrance.fr
 */
export const inter = {
  variable: "--font-sans",
  className: "font-sans",
  style: {
    fontFamily: "system-ui, Helvetica Neue, Arial, sans-serif",
  },
};

export const montserrat = inter; // même police pour tout (UI + titres)

