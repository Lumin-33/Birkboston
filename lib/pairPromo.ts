export function computePairPromo(cart: any[]) {
  if (!cart || cart.length < 2) return { promoIndexes: [], promoTotal: 0, discountByIndex: {} };

  type CartEntry = { index: number; price: number; item: any };
  let expanded: CartEntry[] = [];
  cart.forEach((item, idx) => {
    let raw = typeof item.price === "function"
        ? item.price(1)
        : item.price ?? item.product?.price ?? 0;
    const price = Number(raw);
    for (let q = 0; q < (item.quantity ?? 1); q++) {
      expanded.push({ index: idx, price, item });
    }
  });

  expanded.sort((a, b) => a.price - b.price);

  const discountByIndex: Record<number, number> = {};
  let promoTotal = 0;
  const promoIndexes: number[] = [];
  for (let i = 1; i < expanded.length; i += 2) {
    const first = expanded[i - 1];
    const second = expanded[i];
    const promoTarget = first.price <= second.price ? first : second;
    const discount = Math.round(promoTarget.price * 0.3 * 100) / 100;
    discountByIndex[promoTarget.index] = (discountByIndex[promoTarget.index] || 0) + discount;
    promoIndexes.push(promoTarget.index);
    promoTotal += discount;
  }
  return { promoIndexes, promoTotal, discountByIndex };
}
