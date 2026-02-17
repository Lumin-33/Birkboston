// app/[locale]/videos/page.tsx
import { getAllVideos } from '@/lib/videos'
import { notFound } from 'next/navigation'
import FooterOverlayGlassmorph from '@/components/FooterOverlayGlassmorph'

type Params = { params: { locale: string } }

export async function generateStaticParams() {
  return ['fr', 'en'].map((locale) => ({ locale }))
}

export default async function VideosPage({ params }: Params) {
  const { locale } = params
  const videos = await getAllVideos(locale)

  if (!videos.length) {
    notFound()
  }

  return (
    <div className="w-full min-h-screen font-sans bg-luxury-gold overflow-x-hidden pb-14">
      {/* Intro */}
      <section className="pt-24 lg:pt-32 px-4 text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#c7a86a] via-[#fff7c1] to-[#96824a] drop-shadow-xl mb-6 uppercase">
          {locale === 'fr' ? 'Nos Vidéos' : 'Our Videos'}
        </h1>
        <p className="max-w-2xl mx-auto text-neutral-700 text-lg mb-12">
          {locale === 'fr'
            ? "Découvrez nos vidéos produits pour une immersion totale."
            : "Explore our product videos for a full immersive experience."}
        </p>
      </section>

      {/* Grid */}
      <main className="px-4 sm:px-8 lg:px-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {videos.map(({ slug, title, thumbnail, videoUrl }) => (
            <article
              key={slug}
              className="flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden hover:shadow-[0_20px_40px_rgba(0,0,0,0.15)] transition-shadow"
            >
              <div className="relative w-full aspect-video bg-black/5">
                <video
                  src={videoUrl}
                  poster={thumbnail}
                  controls
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h2 className="text-xl font-semibold mb-4 line-clamp-2 text-neutral-900">
                  {title}
                </h2>
                {/* CTA vers la fiche produit */}
                <a
                  href={`/${locale}/products/${slug}`}
                  className="mt-auto block w-full text-center py-3 bg-gradient-to-r from-[#c7a86a] via-[#fff7c1] to-[#96824a] text-neutral-900 font-semibold rounded-full hover:scale-105 hover:shadow-lg transition"
                >
                  {locale === 'fr' ? 'Voir le produit' : 'See Product'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Footer glassmorph */}
      <FooterOverlayGlassmorph />
    </div>
  )
}
