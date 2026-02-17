import dayjs from "dayjs";

export default function ProductPriceDashboard({ product }: { product: any }) {
  const now = dayjs();
  const hasFlash =
    !!product.price_flash &&
    !!product.flash_ends_at &&
    dayjs(product.flash_ends_at).isAfter(now);

  return (
    <div className="flex items-center gap-2">
      {hasFlash ? (
        <>
          <span className="text-[#d0001f] font-bold">{product.price_flash} €</span>
          <span className="line-through text-[#00c292]">{product.price} €</span>
          {product.old_price && (
            <span className="line-through text-xs text-zinc-400">{product.old_price} €</span>
          )}
          <span className="ml-2 px-2 py-0.5 bg-[#ffe3e3] text-[#d0001f] text-xs font-bold rounded-full">
            Flash
          </span>
        </>
      ) : (
        <>
          <span>{product.price} €</span>
          {product.old_price ? (
            <span className="text-[#00c292] font-semibold text-xs line-through">{product.old_price} €</span>
          ) : null}
        </>
      )}
    </div>
  );
}
