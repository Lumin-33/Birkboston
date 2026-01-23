'use client';

export default function BirkBostonShippingTracker({
  steps,
}: {
  steps: { date: string; label: string }[];
}) {
  return (
    <section className="py-12">
      <div className="flex justify-between items-center">
        {steps.map((s, i) => (
          <div key={i} className="flex-1 text-center relative">
            <div className="mx-auto w-10 h-10 bg-black text-white rounded-full flex items-center justify-center mb-2">
              {i === 0 ? "🛒" : i === 1 ? "🚚" : "🎁"}
            </div>
            <div className="text-sm">{s.date}</div>
            <div className="text-xs text-gray-600">{s.label}</div>
            {i < steps.length - 1 && (
              <div className="absolute top-5 right-0 w-full h-px bg-gray-300"></div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// Métadonnées par défaut
export const default_colors = {
  primary: "#f9f9f9",
  secondary: "#333333",
};
export const default_components = [
  "homepage",
  "productPage",
  "reviews",
  "shippingTracker",
];
