export function openCart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cart:open"));
    window.dispatchEvent(new CustomEvent("cart:toggle", { detail: true }));
  }
}