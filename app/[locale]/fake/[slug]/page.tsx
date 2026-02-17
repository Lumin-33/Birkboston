import { Metadata } from "next";
import Image from "next/image";

type Props = {
  params: { slug: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = params;

  const title = `🔥 Vente privée - ${slug}`;
  const description =
    "15 paniers pour remplacer votre sac à main cet été. Jusqu’à -70%, stock limité.";
  const imageUrl = "https://www.freshmode.fr/images/landing/freshmode.jpeg";
  const pageUrl = `https://www.freshmode.fr/fr/landing/${slug}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "Vente privée Freshmode",
        },
      ],
      url: pageUrl,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function FakePage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <div className="relative w-full h-[80vh] md:h-[100vh]">
        <Image
          src="/images/fake-bag.jpeg"
          alt="Sac tendance"
          fill
          className="object-cover w-full h-full"
          priority
        />
        <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center text-white px-6 text-center">
          <h1 className="text-2xl md:text-4xl font-bold mb-2 drop-shadow">
            15 paniers
          </h1>
          <p className="text-base md:text-lg mb-2 drop-shadow">
            pour remplacer votre sac à main cet été
          </p>
          <p className="text-sm md:text-base mb-4 drop-shadow">
            Jusqu’à -70% de réduction. Paiement en 4x sans frais. Stock limité.
          </p>
          <a
            href="/fr"
            className="bg-white text-black px-6 py-3 rounded-md font-semibold shadow hover:bg-gray-200 transition"
          >
            Voir la boutique
          </a>
        </div>
      </div>
    </div>
  );
}
