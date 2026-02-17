// components/CustomerReviews.tsx

const reviews = [
  {
    name: "Emma L.",
    content:
      "J’ai commandé un sac Céline et il est absolument somptueux. La livraison était rapide, et le packaging digne des grandes maisons. Merci Freshmode.",
    note: 5,
  },
  {
    name: "Jules R.",
    content:
      "Le sac Goyard que j’ai reçu est un vrai bijou. On sent que l’authenticité est au rendez-vous. Une expérience d’achat très premium.",
    note: 5,
  },
  {
    name: "Sofia M.",
    content:
      "Service client très réactif. J’ai pu changer de modèle sans difficulté. Mon sac Dior est encore plus beau en vrai que sur les photos.",
    note: 4,
  },
  {
    name: "Mathis P.",
    content:
      "J’ai offert un sac Coach à ma femme, elle l’adore. Cuir impeccable, finitions soignées, livraison en 3 jours. Une référence dans l’univers du luxe.",
    note: 5,
  },
];

export default function CustomerReviews() {
  return (
    <section className="pt-24 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        <h2
          className="
    w-full
    text-3xl md:text-4xl
    font-serif
    font-extrabold
    text-center
    mb-10
    tracking-[0.06em]
    text-white
    drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)]
    relative
    z-10
  "
          style={{
            letterSpacing: "0.08em",
            lineHeight: 1.2,
            textShadow: "0 2px 16px rgba(0,0,0,0.12)",
          }}
        >

        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {reviews.map((review, i) => (
            <div
              key={i}
              className="bg-neutral-50 rounded-xl shadow p-6 flex flex-col items-start"
            >
              <div className="flex items-center mb-3">
                {/* Étoiles Trustpilot */}
                <div className="flex mr-3">
                  {/* Étoiles pleines vert Trustpilot */}
                  {Array.from({ length: review.note }).map((_, idx) => (
                    <span
                      key={idx}
                      className="text-lg"
                      style={{ color: "#00B67A" }}
                      aria-label="star"
                    >
                      ★
                    </span>
                  ))}
                  {/* Étoiles vides */}
                  {Array.from({ length: 5 - review.note }).map((_, idx) => (
                    <span
                      key={idx}
                      className="text-lg text-neutral-300"
                      aria-label="empty-star"
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="text-sm text-neutral-600 font-medium">{review.name}</span>
              </div>
              <p className="text-neutral-700 text-base">{review.content}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}