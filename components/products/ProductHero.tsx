"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface ProductHeroProps {
  imageUrl: string;
  altText?: string;
  heading?: string;
}

export default function ProductHero({
  imageUrl,
  altText = "",
  heading = "Découvrez la nouvelle collection",
}: ProductHeroProps) {
  const containerRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    if (containerRef.current && titleRef.current) {
      gsap.fromTo(
        titleRef.current,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 1.2,
          ease: "power3.out",
          delay: 0.3,
        }
      );
    }
  }, []);

  return (
    <section
      ref={containerRef}
      className={cn(
        // Hero très haut : quasiment plein écran sur mobile ET desktop
        "relative w-full h-[88vh] sm:h-[82vh] flex items-end justify-center overflow-hidden",
        "bg-black"
      )}
    >
      {/* Image : focus sur le haut/visage mobile, centre desktop */}
      <Image
        src={imageUrl}
        alt={altText}
        fill
        priority
        className="object-cover object-[50%_12%] sm:object-center opacity-90 transition-all duration-700"
      />

      {/* Overlay luxe pour lisibilité du titre */}
      <div className="absolute inset-0 bg-black/25 z-10 pointer-events-none" />

      {/* Titre parfaitement visible, jamais collé en bas */}
      <div className="relative z-20 pb-12 sm:pb-20 px-6 text-center w-full flex flex-col items-center">
        <h1
          ref={titleRef}
          className="text-white text-4xl sm:text-7xl font-semibold drop-shadow-2xl tracking-tight"
        >
          {heading}
        </h1>
      </div>
    </section>
  );
}
