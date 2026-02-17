"use client";

import { useState } from "react";
import Image from "next/image";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ProductImageModal } from "@/components/ui/image-modal";

interface ProductGalleryProps {
  images: string[];
  productName: string;
  productDescription: string;
  setProductName?: (name: string) => void;
  setProductDescription?: (description: string) => void;
  className?: string;
}

export function ProductGallery({
  images,
  productName,
  productDescription,
  setProductName,
  setProductDescription,
  className,
}: ProductGalleryProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const openModal = () => setModalOpen(true);

  return (
    <div className={cn("space-y-5", className)}>
      {/* ✅ Nom éditable ou affiché */}
      {setProductName ? (
        <input
          type="text"
          className="font-bold text-xl mb-2 w-full bg-transparent outline-none"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
        />
      ) : (
        <h2 className="font-bold text-xl mb-2">{productName}</h2>
      )}

      {/* ✅ Description éditable ou affichée */}
      {setProductDescription ? (
        <textarea
          className="text-base text-muted-foreground w-full bg-transparent outline-none resize-none mb-3"
          value={productDescription}
          onChange={(e) => setProductDescription(e.target.value)}
          rows={2}
        />
      ) : (
        <p className="text-base text-muted-foreground mb-3">{productDescription}</p>
      )}

      {/* ✅ Image principale sur desktop */}
      <motion.div
        key={selectedImage}
        initial={{ opacity: 0.6, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        onClick={openModal}
        className="hidden md:block overflow-hidden rounded-xl border border-border bg-background shadow-sm max-h-[480px] cursor-zoom-in"
      >
        <AspectRatio ratio={1}>
          <Image
            src={images[selectedImage]}
            alt={`${productName} - Image ${selectedImage + 1}`}
            layout="fill"
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            objectFit="cover"
          />
        </AspectRatio>
      </motion.div>

      {/* ✅ Image principale mobile-only avec zoom hint */}
      <div
        className="md:hidden overflow-hidden rounded-xl border border-border cursor-zoom-in"
        onClick={openModal}
      >
        <AspectRatio ratio={1}>
          <Image
            src={images[selectedImage]}
            alt={`${productName} - Image mobile`}
            layout="fill"
            priority
            sizes="100vw"
            objectFit="cover"
          />
        </AspectRatio>
        <p className="mt-1 text-xs text-center text-muted-foreground">
          👆 Touchez l’image pour zoomer
        </p>
      </div>

      {/* ✅ Modal de zoom */}
      <ProductImageModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        image={images[selectedImage]}
        productName={productName}
      />

      {/* ✅ Carrousel horizontal */}
      {images.length > 1 && (
        <motion.div
          className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 snap-x"
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          {images.map((image, index) => (
            <motion.button
              key={index}
              onClick={() => setSelectedImage(index)}
              className={cn(
                "shrink-0 snap-center border-2 rounded-md overflow-hidden transition-all duration-200",
                selectedImage === index
                  ? "border-black ring-2 ring-black/10"
                  : "border-border hover:border-muted-foreground"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <AspectRatio ratio={1} className="h-16 w-16 sm:h-20 sm:w-20">
                <Image
                  src={image}
                  alt={`${productName} - Miniature ${index + 1}`}
                  layout="fill"
                  sizes="80px"
                  objectFit="cover"
                />
              </AspectRatio>
            </motion.button>
          ))}
        </motion.div>
      )}
    </div>
  );
}
