"use client";

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from "framer-motion";

type HeroMedia = {
  url: string;
  name: string;
  subtitle?: string;
  type: "image" | "video";
  badge?: string;
  brandLogoUrl?: string;
  tagline?: string;
};

export function HeroCarousel({
  zone,
  images,
}: {
  zone: string;
  images: HeroMedia[];
}) {
  const [index, setIndex] = useState(0);
  const dragOriginX = useRef(0);

  useEffect(() => {
    if (images.length === 0) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % images.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <section className="relative w-full h-[60vh] bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Aucune image à afficher</p>
      </section>
    );
  }

  const image = images[index];
  if (!image.name) image.name = zone;

  function handleDragEnd(event: any, info: { offset: { x: number } }) {
    const swipe = info.offset.x;
    if (swipe < -70) {
      setIndex((prev) => (prev + 1) % images.length);
    } else if (swipe > 70) {
      setIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  }

  return (
    <section className="relative w-full h-[88vh] sm:h-[82vh] overflow-hidden group select-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 1.03, x: 64 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.98, x: -64 }}
          transition={{ duration: 0.7, ease: "circOut" }}
          className="absolute inset-0 w-full h-full"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.13}
          onDragEnd={handleDragEnd}
        >
          {image.type === "video" ? (
            <video
              src={image.url}
              className="
                absolute inset-0 w-full h-full object-cover 
                object-[50%_13%] 
                sm:object-[50%_18%]
                transition-all duration-700 bg-[#efe4c9]
              "
              autoPlay
              loop
              muted
              playsInline
              poster={images.find((img) => img.type === "image")?.url}
              style={{
                background: "#efe4c9",
                display: "block",
                objectPosition: "50% 13%", // fallback CSS for mobile
              }}
              onError={(e) => {
                (e.target as HTMLVideoElement).style.display = 'none';
              }}
            />
          ) : (
            <Image
              alt={image.name}
              src={image.url}
              fill
              priority
              className="
                object-cover
                object-[50%_13%]
                sm:object-[50%_18%]
                transition-all duration-700
              "
              style={{
                objectPosition: "50% 13%", // fallback CSS for mobile
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* ...le reste inchangé */}
      {/* Overlay luxe + gradient anim reveal */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.3, delay: 0.2 }}
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: "linear-gradient(180deg,#221c12a6 0%,#221c1211 60%,#fff7e11c 100%)",
        }}
      />
      <motion.div
        key={index}
        initial={{ opacity: 0, y: 56 }}
        animate={{ opacity: 0.23, y: 0 }}
        exit={{ opacity: 0, y: 28 }}
        transition={{ duration: 1.1, ease: "circOut" }}
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: "radial-gradient(circle at 70% 40%, #ffe7b6 0%, transparent 66%)",
        }}
      />

      {/* ...badges, texte, navigation, etc */}
      {/* (inchangé) */}
      {/* ... */}

      <div className="absolute z-30 bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
        {images.map((img, i) => (
          <button
            key={i}
            aria-label={`Visuel ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2.5 w-2.5 rounded-full ring-1 ring-[#f7e7c1] transition-all duration-300 ${
              index === i ? "bg-[#c7a86a] scale-125 shadow-xl" : "bg-[#ede3c5]/80"
            }`}
            style={{ outline: "none" }}
          />
        ))}
      </div>
    </section>
  );
}
