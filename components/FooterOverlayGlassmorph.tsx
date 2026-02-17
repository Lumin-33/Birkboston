import { Truck, ShieldCheck, Smile, Users } from "lucide-react";

export default function FooterOverlayGlassmorph() {
  return (
    // Ajoute `hidden md:block` ici pour cacher en mobile (<768px)
    <div className="fixed left-0 right-0 bottom-0 z-30 pointer-events-none hidden md:block">
      <div
        className="
          flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-8 px-6 py-3
          font-sans text-[16px] rounded-t-2xl
          bg-black/80 backdrop-blur-xl border-t border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.20)]
          pointer-events-auto
        "
        style={{
          boxShadow: "0 8px 32px 0 rgba(20,20,20,0.22), 0 1.5px 6px 0 rgba(0,0,0,0.10)",
          borderTop: "1.5px solid rgba(255,255,255,0.09)",
          backdropFilter: "blur(20px)",
        }}
      >
        <span className="flex items-center gap-3 text-white font-extrabold drop-shadow-xl tracking-wide">
          <Truck strokeWidth={1.8} className="w-6 h-6 text-white/90" />
          <span>
            <span className="font-bold">LIVRAISON GRATUITE</span> internationale en 2 à 8 jours ouvrés
          </span>
        </span>
        <span className="flex items-center gap-3 text-white font-extrabold drop-shadow-xl tracking-wide">
          <ShieldCheck strokeWidth={1.8} className="w-6 h-6 text-white/90" />
          <span>
            <span className="font-bold">PAIEMENT 100% SÉCURISÉ</span>
          </span>
        </span>
        <span className="flex items-center gap-3 text-white font-extrabold drop-shadow-xl tracking-wide">
          <Smile strokeWidth={1.8} className="w-6 h-6 text-white/90" />
          <span>
            <span className="font-bold">GARANTIE</span> SATISFAIT OU REMBOURSÉ 14J
          </span>
        </span>
        <span className="flex items-center gap-3 text-white font-extrabold drop-shadow-xl tracking-wide">
          <Users strokeWidth={1.8} className="w-6 h-6 text-white/90" />
          <span>
            <span className="font-bold">REJOIGNEZ PLUS DE 80.000</span> CLIENTS SATISFAITS
          </span>
        </span>
      </div>
    </div>
  );
}
