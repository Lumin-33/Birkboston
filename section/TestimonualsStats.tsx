"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface StatItem {
  value: number;
  suffix?: string;
  description: string;
}

const stats: StatItem[] = [
  { value: 94, suffix: "%", description: "Clients affirment que la qualité dépasse leurs attentes." },
  { value: 91, suffix: "%", description: "Disent qu’ils recommanderaient Soléna paris à un ami." },
  { value: 89, suffix: "%", description: "Sont satisfaits du rapport qualité/prix." },
];

// Dimensions du cercle
const RADIUS = 40;
const STROKE = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TestimonialsStats() {
  const [counts, setCounts] = useState(stats.map(() => 0));
  const circlesRef = useRef<(SVGCircleElement | null)[]>([]);
  const countersRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    stats.forEach((stat, idx) => {
      const circle = circlesRef.current[idx];
      const counter = countersRef.current[idx];
      if (!circle || !counter) return;

      // reset avant animation
      gsap.set(circle, { strokeDasharray: CIRCUMFERENCE, strokeDashoffset: CIRCUMFERENCE });
      gsap.set(counter, { innerText: 0 });

      gsap.to(circle, {
        strokeDashoffset: CIRCUMFERENCE - (stat.value / 100) * CIRCUMFERENCE,
        duration: 2,
        ease: "power2.out",
        scrollTrigger: {
          trigger: circle,
          start: "top 80%",
        },
      });

      gsap.to(counter, {
        innerText: stat.value,
        duration: 2,
        ease: "power2.out",
        snap: { innerText: 1 },
        scrollTrigger: {
          trigger: counter,
          start: "top 80%",
        },
        onUpdate: function () {
          setCounts((prev) =>
            prev.map((val, i) => (i === idx ? Math.round((this.targets()[0] as any).innerText) : val))
          );
        },
      });
    });
  }, []);

  return (
    <section className="py-12 bg-gray-50 p-5 md:px-20 grid md:grid-cols-2 gap-5">
      {/* Colonne gauche */}
      <div className="flex flex-col justify-center md:p-10 space-y-5 items-center text-center">
        <h1 className="text-2xl md:text-5xl font-bold">Résultats</h1>
        <p>Découvrez comment nos clients vivent l'expérience Soléna Paris au quotidien.</p>
      </div>

      {/* Colonne droite */}
      <div className="max-w-4xl mx-auto text-center px-4">
        <h2 className="text-xl md:text-2xl font-bold mb-6">Ils en parlent mieux que nous</h2>
        <div className="flex flex-col gap-3">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 bg-white rounded-lg shadow p-3"
            >
              {/* Cercle animé */}
              <div className="w-1/3 relative md:w-24 md:h-24">
                <svg
                  className="transform -rotate-90"
                  width="100%"
                  height="100%"
                  viewBox="0 0 100 100"
                >
                  {/* Cercle de fond */}
                  <circle
                    cx="50"
                    cy="50"
                    r={RADIUS}
                    stroke="#e5e7eb"
                    strokeWidth={STROKE}
                    fill="transparent"
                  />
                  {/* Cercle animé */}
                  <circle
                    ref={(el: SVGCircleElement | null) => {
                      circlesRef.current[idx] = el;
                    }}
                    cx="50"
                    cy="50"
                    r={RADIUS}
                    stroke="black"
                    strokeWidth={STROKE}
                    fill="transparent"
                    strokeLinecap="round"
                  />
                </svg>
                {/* Texte centré animé */}
                <div
                  ref={(el: HTMLDivElement | null) => {
                    countersRef.current[idx] = el;
                  }}
                  className="absolute inset-0 flex items-center justify-center text-sm md:text-lg font-bold"
                >
                  {counts[idx]}
                  {stat.suffix}
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-700 text-left text-sm md:text-base w-2/3">{stat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
