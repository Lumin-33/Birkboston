// components/ui/Carousel.tsx
"use client";

import { useEffect, useRef, useState } from "react";

export type CarouselProps<T> = {
  id: string;
  items: T[];
  renderItem: (item: T, i: number) => React.ReactNode;
  className?: string;
};

export default function Carousel<T>({ id, items, renderItem, className }: CarouselProps<T>) {
  const railRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // calcule l’item le + centré
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const onScroll = () => {
      const children = Array.from(el.children) as HTMLElement[];
      const center = el.scrollLeft + el.clientWidth / 2;
      let closest = 0;
      let minDist = Infinity;
      children.forEach((child, i) => {
        const childCenter = child.offsetLeft + child.clientWidth / 2;
        const dist = Math.abs(center - childCenter);
        if (dist < minDist) {
          minDist = dist;
          closest = i;
        }
      });
      setActiveIndex(closest);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollBy = (dir: number) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className={`relative ${className || ""}`}>
      {/* Rail */}
      <div
        id={id}
        ref={railRef}
        className="carousel w-full gap-4 overflow-y-hidden scroll-smooth"
      >
        {items.map((item, i) => renderItem(item, i))}
      </div>

      {/* Flèches */}
      <button
        onClick={() => scrollBy(-1)}
        className="btn btn-circle btn-ghost absolute left-2 top-1/2 -translate-y-1/2 z-10"
      >
        ❮
      </button>
      <button
        onClick={() => scrollBy(1)}
        className="btn btn-circle btn-ghost absolute right-2 top-1/2 -translate-y-1/2 z-10"
      >
        ❯
      </button>

      {/* Indicateurs */}
      <div className="flex justify-center gap-2 mt-4">
        {items.map((_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i === activeIndex ? "bg-black" : "bg-gray-300"}`}
          />
        ))}
      </div>
    </div>
  );
}
