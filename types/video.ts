// types/video.ts

/**
 * Représente une vidéo uploadée via le dashboard.
 */
export type Video = {
  /** UUID auto-généré en base */
  id: string

  /** Référence à la boutique */
  shop_id: string

  /** Code de langue (ex. 'fr', 'en') */
  locale: string

  /** Titre saisi par l’utilisateur */
  title: string

  /** Slug unique (pour l’URL) */
  slug: string

  /** Description optionnelle de la vidéo */
  description: string | null

  /** Chemin de stockage dans Supabase Storage, ex. "shopId/mon-video.mp4" */
  storage_path: string

  /** Chemin de la miniature dans Supabase Storage, ex. "shopId/mon-thumb.jpg" */
  thumbnail_path: string | null

  /** Date de création en ISO string, renvoyée par Supabase */
  created_at: string
}
