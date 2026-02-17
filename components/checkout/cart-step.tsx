'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useCart as useGlobalCart } from '@/hooks/use-cart';
import { useEffect, ReactElement } from 'react';
import { useCheckout } from './checkout-provider';

function unitPrice(item: any): number {
  // Nouveau format : champs au niveau de la ligne
  if (!('product' in item) || !item.product) {
    const pf = item?.price_flash;
    const p = item?.price;
    return typeof pf === 'number' && !Number.isNaN(pf) ? pf : Number(p ?? 0);
  }
  // Ancien format : champs sous `product`
  const pf = item.product?.price_flash;
  const p = item.product?.price;
  return typeof pf === 'number' && !Number.isNaN(pf) ? pf : Number(p ?? 0);
}

function isFlashPrice(item: any): boolean {
  if ('product' in item && item.product) {
    return typeof item.product?.price_flash === 'number' && !Number.isNaN(item.product.price_flash);
  }
  return typeof item?.price_flash === 'number' && !Number.isNaN(item.price_flash);
}

function productName(item: any): string {
  if ('product' in item && item.product) return item.product?.name ?? item.name ?? 'Produit';
  return item.name ?? 'Produit';
}

function productImage(item: any): string {
  if ('product' in item && item.product) return item.product?.image_url ?? '/placeholder.png';
  return item.image_url ?? item.image ?? '/placeholder.png';
}

function productId(item: any): string {
  if (item?.product_id) return String(item.product_id);
  if ('product' in item && item.product?.id) return String(item.product.id);
  return String(item?.id ?? '');
}

export function CartStep(): ReactElement {
  // Hook panier : expose `items`
  const { items: cart } = useGlobalCart();
  const { nextStep } = useCheckout();

  const total = cart.reduce((sum: number, item: any) => sum + unitPrice(item) * Number(item.quantity ?? 0), 0);

  useEffect(() => {
    localStorage.setItem('checkout_total', total.toFixed(2));
  }, [total]);

  useEffect(() => {
    if (cart.length > 0) {
      const formattedCart = cart.map((item: any) => ({
        product_id: productId(item),
        name: productName(item),
        size: item.size ?? '',
        color: item.color ?? '',
        quantity: Number(item.quantity ?? 0),
        image: productImage(item),
        price: unitPrice(item),
        // On persiste le prix flash uniquement s'il existe dans le format courant
        price_flash: isFlashPrice(item) ? unitPrice(item) : undefined,
      }));
      localStorage.setItem('checkout_cart', JSON.stringify(formattedCart));
    } else {
      localStorage.removeItem('checkout_cart');
    }
  }, [cart]);

  if (cart.length === 0) {
    return (
      <div className="text-center py-24">
        <h2 className="text-2xl font-semibold">Votre panier est vide</h2>
        <p className="text-muted-foreground mt-2">Ajoutez des articles pour continuer votre commande.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        {cart.map((item: any, index: number) => {
          const flash = isFlashPrice(item);
          const img = productImage(item);
          const name = productName(item);
          const qty = Number(item.quantity ?? 0);
          const line = unitPrice(item) * qty;
          const old = ('product' in item && item.product)
            ? Number(item.product?.price ?? 0) * qty
            : Number(item.price ?? 0) * qty;

          return (
            <div key={index} className="flex gap-4 items-center border-b pb-4 relative">
              {flash && (
                <span
                  className="absolute left-0 top-0 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-br-lg z-20 shadow"
                  style={{ letterSpacing: 1.2 }}
                >
                  VENTE FLASH
                </span>
              )}

              <div className="relative w-24 h-24 flex-shrink-0">
                <Image src={img} alt={name} fill className="object-cover rounded" />
              </div>

              <div className="flex-1">
                <h3 className="font-semibold">{name}</h3>
                {item.color && typeof item.color === 'string' && (
                  <p className="text-sm text-muted-foreground">Couleur : {item.color}</p>
                )}
                {item.size && (typeof item.size === 'string' || typeof item.size === 'number') && (
                  <p className="text-sm text-muted-foreground">Taille : {item.size}</p>
                )}
                <p className="text-sm text-muted-foreground">Quantité : {qty}</p>
              </div>

              <div className="font-semibold text-right">
                <span className={flash ? 'text-red-600 font-extrabold' : ''}>{line.toFixed(2)} €</span>
                {flash && (
                  <>
                    <span className="ml-1 text-xs bg-red-100 text-red-600 px-1 rounded">Flash !</span>
                    <br />
                    <span className="block text-gray-500 text-xs line-through">{old.toFixed(2)} €</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center border-t pt-4">
        <span className="text-lg font-medium">Total</span>
        <span className="text-lg font-semibold">{total.toFixed(2)} €</span>
      </div>

      <div className="text-right">
        <Button onClick={nextStep} className="h-12 px-8 text-base">
          Continuer
        </Button>
      </div>
    </div>
  );
}