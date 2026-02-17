import { motion } from "framer-motion";
import { HeroCarousel } from "./hero-carousel";

// Type source (images depuis la BDD)
type HeroImage = { url: string; name: string };
type Props = {
  images: HeroImage[];
};

export default function HomeHeroClient({ images }: Props) {
  // PATCH : Ajout du champ type, pour TS
  const normalizedImages = images.map((img) => ({
    ...img,
    name: img.name ?? "Visuel",
    type: img.url.endsWith(".mp4") ? "video" as const : "image" as const,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "anticipate" }}
      className="w-full min-h-[380px] md:min-h-[510px] glassmorphism-card rounded-3xl shadow-2xl mb-12 overflow-hidden relative flex items-center justify-center"
      style={{
        background: "linear-gradient(135deg, rgba(34,34,40,0.92) 0%, rgba(60,65,80,0.90) 100%)",
        border: "1.5px solid rgba(255,255,255,0.12)",
        backdropFilter: "blur(18px)",
      }}
    >
      <div className="w-full">
        <HeroCarousel images={normalizedImages} zone="" />
      </div>
      <motion.div
        className="absolute top-6 left-6 px-5 py-1 rounded-xl bg-black/70 text-white font-extrabold tracking-widest text-[1rem] uppercase shadow-lg"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.25, duration: 0.55 }}
      >
        Luxe accessible à tous
      </motion.div>
    </motion.div>
  );
}
