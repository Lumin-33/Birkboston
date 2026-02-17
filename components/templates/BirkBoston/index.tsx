"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Homepage from "./Homepage";
import ProductPage from "./ProductPage";
import ReviewsSection from "./ReviewsSection";
import ShippingTracker from "./ShippingTracker";
import BillingPage from "./BillingPage";
import FaQPage from "./FaQPage";
import TermsShopPage from "./TermsShopPage";
import LegalMentionPage from "./LegalMentionPage";
import ContactFormSolena from "./ContactPageSolena"; // <-- import ContactFormSolena

function isProductView(s?: string | null) {
  if (!s) return false;
  return /(^|[?#&/])(?:product|product-page)(?:$|[=&/#?])/i.test(s) || /product/i.test(s);
}

export default function BirkBostonTemplateSwitcher(props: any) {
  const sp = useSearchParams();
  const view = sp?.get("view") || "";

  const isClient = typeof window !== "undefined";
  const [hash, setHash] = useState<string>(isClient ? window.location.hash : "");

  useEffect(() => {
    const read = () => setHash(window.location.hash || "");
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const wantsProduct = isProductView(view) || isProductView(hash);
  const wantsShipping = /shipping/i.test(view) || /shipping/i.test(hash);
  const wantsBilling = /billing/i.test(view) || /billing/i.test(hash);
  const wantsFaq = /faq/i.test(view) || /faq/i.test(hash);
  const wantsTerms = /terms|terms-shop/i.test(view) || /terms|terms-shop/i.test(hash);
  const wantsLegal = /legal|legal-mention/i.test(view) || /legal|legal-mention/i.test(hash);
  const wantsContact = /contact|contact-form/i.test(view) || /contact|contact-form/i.test(hash); // <-- détection ContactFormSolena

  const key = hash + view;

  if (wantsProduct) return <ProductPage {...props} key={key} />;
  if (wantsShipping) return <ShippingTracker {...props} key={key} />;
  if (wantsBilling) return <BillingPage {...props} key={key} />;
  if (wantsFaq) return <FaQPage {...props} key={key} />;
  if (wantsTerms) return <TermsShopPage {...props} key={key} />;
  if (wantsLegal) return <LegalMentionPage {...props} key={key} />;
  if (wantsContact) return <ContactFormSolena {...props} key={key} />; // <-- retourner ContactFormSolena

  return <Homepage {...props} key={key} />;
}

// Named exports
export { default as Homepage } from "./Homepage";
export { default as ProductPage } from "./ProductPage";
export { default as ReviewsSection } from "./ReviewsSection";
export { default as ShippingTracker } from "./ShippingTracker";
export { default as BillingPage } from "./BillingPage";
export { default as FaQPage } from "./FaQPage";
export { default as TermsShopPage } from "./TermsShopPage";
export { default as LegalMentionPage } from "./LegalMentionPage";
export { default as ContactFormSolena } from "./ContactPageSolena"; // <-- export ContactFormSolena

// Métadonnées
export const default_colors = {
  primary: "#f9f9f9",
  secondary: "#333333",
};

export const default_components = [
  "homepage",
  "productPage",
  "reviews",
  "shippingTracker",
  "billingPage",
  "faQPage",
  "termsShopPage",
  "legalMentionPage",
  "ContactPageSolena", // <-- ajouter ContactFormSolena
];
