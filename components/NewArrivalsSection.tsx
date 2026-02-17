// components/NewArrivalsSection.tsx

const images = [
  {
    src: "/images/arrival1.jpg",
    alt: "Nouvelle collection 1",
  },
  {
    src: "/images/arrival2.jpg",
    alt: "Nouvelle collection 2",
  },
  {
    src: "/images/arrival3.jpg",
    alt: "Nouvelle collection 3",
  },
  {
    src: "/images/arrival4.jpg",
    alt: "Nouvelle collection 4",
  },
];

export default function NewArrivalsSection() {
  return (
    <section>
      {/* Hero / tagline */}
      <div className="bg-gradient-to-b from-neutral-50 to-transparent py-16 px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
         
        </h2>
        <p className="max-w-2xl mx-auto text-neutral-600 text-lg md:text-xl mb-6">
         
        </p>
        <a
          href="/fr/products"
          className="inline-block font-semibold underline underline-offset-4 hover:text-black transition"
        >
          
        </a>
      </div>
    </section>
  );
}