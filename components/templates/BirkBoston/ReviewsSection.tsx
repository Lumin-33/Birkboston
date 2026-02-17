//components/templates/BirkBoston/ReviewsSection.tsx
'use client';

import { Carousel } from "@/components/ui/carousel";

export default function BirkBostonReviews({ reviews }: { reviews: any[] }) {
  return (
    <section className="py-10 sm:py-14 bg-gray-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <h3 className="text-center text-xl sm:text-2xl lg:text-3xl mb-6 sm:mb-8">
          + de 2 500 avis
        </h3>

        <Carousel>
          {reviews.map((r) => (
            <div key={r.id} className="p-3 sm:p-4 bg-white rounded-xl shadow-sm">
              <img
                src={r.image}
                alt={r.author}
                className="w-full h-44 sm:h-48 object-cover rounded-lg"
              />
              <p className="mt-3 sm:mt-4 text-sm sm:text-base">{r.text}</p>
              <div className="mt-2 text-xs sm:text-sm text-gray-500">{r.author}</div>
            </div>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
