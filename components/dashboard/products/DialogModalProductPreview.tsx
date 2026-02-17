
//"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { X, CheckCircle2 } from "lucide-react";
import { gsap } from "gsap";

export default function DialogModalProductPreview({
  open,
  onClose,
  onConfirm,
  product,
  loading
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  product: any;
  loading?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // GSAP anim sur ouverture
  useEffect(() => {
    if (open && ref.current) {
      gsap.fromTo(
        ref.current,
        { y: 60, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={ref}
        className="relative bg-white rounded-3xl shadow-2xl border-2 border-[#00c292] w-full max-w-sm p-6 flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-[#d0001f] rounded-full p-1"
          onClick={onClose}
        >
          <X size={22} />
        </button>
        <div className="font-bold text-2xl text-[#008060] mb-2 text-center">Prévisualisation produit</div>
        <div className="text-gray-500 text-xs mb-2 text-center">{product?.slug}</div>
        <div className="mb-3 flex gap-2 flex-wrap justify-center">
          {product.images?.map((url: string, i: number) =>
            <img key={i} src={url} className="w-16 h-16 object-cover rounded-xl" alt="preview" />
          )}
        </div>
        <div className="text-[#00c292] text-lg mb-1">
          {product.price} €{" "}
          {product.old_price && <span className="text-gray-400 line-through">{product.old_price} €</span>}
        </div>
        <div className="mb-2 text-sm">{product.description}</div>
        <Button
          className="w-full mt-3 bg-[#008060] hover:bg-[#00c292] text-white font-bold rounded-full shadow flex gap-2 items-center justify-center"
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? "Ajout..." : (<><CheckCircle2 size={18} /> Confirmer l’ajout</>)}
        </Button>
      </div>
    </div>
  );
}
