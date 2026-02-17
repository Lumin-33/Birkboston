// components/HeroLifestyle.tsx

export default function HeroLifestyle() {
  return (
    <section className="w-full min-h-screen flex items-center justify-center bg-white">
      <div className="max-w-7xl w-full mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Bloc gauche */}
        <div className="flex flex-col justify-between h-full">
          <div>
            <h1 className="text-3xl md:text-5xl font-extrabold mb-8 leading-tight">
              Ce n'est pas seulement <br className="hidden md:block" />
              une mode, c'est un <br className="hidden md:block" />
              style de vie.
            </h1>
            <a
              href="/fr/products"
              className="inline-flex items-center px-6 py-3 bg-black text-white rounded font-semibold text-base hover:bg-black transition mb-8"
            >
              Notre collection &rarr;
            </a>
          </div>
          {/* Image bas gauche */}
          <div className="mt-8 md:mt-24">
            <img
              src="/images/women-fendi.jpeg"
              alt="Collection été"
              className="rounded-lg shadow-lg object-cover w-full aspect-[4/3] md:aspect-auto"
            />
          </div>
        </div>
        {/* Bloc droit */}
        <div className="flex flex-col justify-between h-full">
          {/* Image haut droite */}
          <div>
            <img
              src="/images/fashion-black.jpeg" 
              alt="Look urbain"
              className="rounded-lg shadow-lg object-cover w-full aspect-[4/3] md:aspect-auto mb-8"
            />
          </div>
          {/* Texte bas droite */}
          <div className="mt-4">
            <p className="text-lg md:text-xl text-neutral-700 mb-6">
              Bienvenue chez <b>Best showroom</b>, où la mode rime avec confort.
              Découvre nos collections pour un look toujours au top.<br />
              Tendance, stylé et fait pour toi.
            </p>
            <a
              href="/products"
              className="font-bold underline underline-offset-4 text-neutral-900 hover:text-black transition"
            >
              Découvrez notre collection
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}