import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ImageCarouselProps {
  images: string[];
}

const ImageCarousel: React.FC<ImageCarouselProps> = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgRatio, setImgRatio] = useState(1); // <= Important !
  const touchStartX = useRef<number | null>(null);

  const goToPrevious = () => setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  const goToNext = () => setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  const goToSlide = (slideIndex: number) => setCurrentIndex(slideIndex);

  // Touch (swipe)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    if (deltaX > 50) goToPrevious();
    if (deltaX < -50) goToNext();
    touchStartX.current = null;
  };

  const onTap = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const bounding = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - bounding.left;
    if (x < bounding.width / 3) goToPrevious();
    else if (x > (2 * bounding.width) / 3) goToNext();
  };

  // Quand l'image charge, on récupère le vrai ratio pour adapter la hauteur
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImgRatio(img.naturalHeight / img.naturalWidth);
  };

  return (
    <div className="relative w-screen max-w-[100vw] left-1/2 right-1/2 -mx-[50vw] px-0 sm:mx-0 sm:left-0 sm:right-0 sm:w-full sm:max-w-full mt-12 sm:mt-20">
      <div
        className="relative overflow-hidden bg-[#f5f5f5] w-full rounded-2xl border border-gray-100 shadow-sm transition-all duration-300"
        style={{
          aspectRatio: "4/3",
          userSelect: "none",
          WebkitTapHighlightColor: "transparent",
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={onTap}
      >
        <img
          src={images[currentIndex]}
          alt={`Product image ${currentIndex + 1}`}
          className="w-full h-full object-cover object-center transition-opacity duration-500 ease-in-out select-none pointer-events-none"
          draggable={false}
          onLoad={handleImageLoad}
          loading="eager"
        />

        {/* Flèches desktop */}
        {images.length > 1 && (
          <div className="absolute inset-0 hidden sm:flex items-center justify-between px-2 sm:px-4 z-10">
            <button
              onClick={e => { e.stopPropagation(); goToPrevious(); }}
              className="bg-white/80 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-shadow duration-200"
              aria-label="Précédent"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={e => { e.stopPropagation(); goToNext(); }}
              className="bg-white/80 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-shadow duration-200"
              aria-label="Suivant"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
      {/* Dots navigation */}
      {images.length > 1 && (
        <div className="flex mt-4 space-x-2 justify-center">
          {images.map((_, slideIndex) => (
            <button
              key={slideIndex}
              onClick={() => goToSlide(slideIndex)}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${currentIndex === slideIndex
                  ? "bg-black scale-100"
                  : "bg-gray-300 scale-90 hover:bg-gray-400"
                }`}
              aria-label={`Aller à l'image ${slideIndex + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageCarousel;
