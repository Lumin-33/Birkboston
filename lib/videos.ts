// lib/videos.ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase.types'

// Initialisation du client Supabase pour usage serveur (Service Role Key)
const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export interface Video {
  slug: string
  title: string
  thumbnail: string
  videoUrl: string
}

// Typage local souple de la table "videos" (hors types générés)
type VideoRow = {
  slug: string
  title: string
  storage_path: string | null
  locale?: string | null
  created_at?: string | null
}

/**
 * Récupère tous les enregistrements de la table `videos` pour une locale donnée
 * et génère les URL publiques (thumbnail + vidéo) via Supabase Storage.
 */
export async function getAllVideos(locale: string): Promise<Video[]> {
  const { data: rows, error } = await supabase
    .from('videos' as any) // table hors mapping -> cast
    .select('slug, title, storage_path')
    .eq('locale', locale)
    .order('created_at', { ascending: false })

  if (error || !rows) {
    console.error('Erreur lors de la récupération des vidéos :', error)
    return []
  }

  const list = rows as VideoRow[]
  const bucket = 'videos'

  return list.map((row) => {
    const path = row.storage_path ?? ''

    // URL publique (thumbnail et vidéo) — même path/bucket ici
    const thumb = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
    const video = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl

    return {
      slug: row.slug,
      title: row.title,
      thumbnail: thumb,
      videoUrl: video,
    }
  })
}
