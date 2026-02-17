const collections = [
  { name: "Femme", href: "/categories/femme" },
  { name: "Homme", href: "/categories/homme" },
  { name: "Tous les produits", href: "/products" },
];

export default function CollectionsList() {
  return (
    <section className="w-full flex items-center">
      <div className="max-w-3xl w-full mx-auto px-8 py-20">
        <h2 className="text-3xl md:text-4xl font-extrabold mb-6 leading-tight">
          Parcourez nos collections
        </h2>
        <p className="text-lg md:text-2xl font-light mb-12 text-neutral-600">
        L’élégance affirmée : nos sacs en édition limitée sont conçus pour durer, et ne séduisent que ceux qui savent choisir.
        </p>
        <ul className="space-y-12">
          {collections.map((col, i) => (
            <li key={col.name}>
              <a
                href={col.href}
                className="flex justify-between items-center group text-xl md:text-2xl font-medium transition"
              >
                <span>{col.name}</span>
                <span className="text-2xl group-hover:translate-x-2 transition-transform duration-150">
                  →
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}