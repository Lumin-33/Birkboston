// components/home/ProductCard.tsx
"use client";

import { motion } from "framer-motion";
import { Tag } from "lucide-react";
import React from "react";

/* ----------------- Stars ----------------- */
function Star({
    fraction = 1,
    size = 16,
    color = "white",
}: {
    fraction?: number;
    size?: number;
    color?: string;
}) {
    const frac = Math.max(0, Math.min(1, fraction || 0));

    return (
        <span
            className="relative inline-flex items-center justify-center rounded-sm"
            style={{
                width: size + 6, // padding autour
                height: size + 6,
                backgroundColor: "#00B67A", // ✅ garder le fond vert
            }}
        >
            {/* remplissage partiel */}
            <span
                className="absolute inset-0 flex items-center justify-center overflow-hidden"
                style={{ width: `${frac * 100}%` }}
            >
                <svg
                    viewBox="0 0 24 24"
                    width={size}
                    height={size}
                    fill={color}
                    className="block"
                >
                    <path d="M12 18.26l6.18 3.73-1.64-7.03L21.91 9.6l-7.19-.61L12 2.5l-2.72 6.49-7.19.61 5.37 5.36L5.82 22z" />
                </svg>
            </span>
        </span>
    );
}


function Stars({
    value,
    size = 16,
    color = "white",
    emptyColor = "rgba(255,255,255,0.3)",
    gapClass = "gap-1",
}: {
    value: number;
    size?: number;
    color?: string;
    emptyColor?: string;
    gapClass?: string;
}) {
    return (
        <div className={`flex items-center ${gapClass}`} aria-label={`${value}/5`}>
            {Array.from({ length: 5 }).map((_, i) => (
                <Star
                    key={i}
                    size={size}
                    color={color}
                    // emptyColor={emptyColor}
                    fraction={value - i}
                />
            ))}
        </div>
    );
}

/* ----------------- Format prix ----------------- */
const formatEUR = (v?: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "";
    try {
        // Format standard
        const formatted = new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR",
        }).format(n);

        // Force "€" au début
        return formatted.replace(/\s?€/, "").trim().replace(/^/, "€ ");
    } catch {
        return `€ ${n.toFixed(2)}`;
    }
};

/* ----------------- Types ----------------- */
export type Product = {
    id: string | number;
    slug?: string;
    name: string;
    price: number;
    old_price?: number | null;
    review_count?: number;
    rating?: number; // ✅ note moyenne
    image_url?: string | null;
    images?: { url: string }[] | string[];
};

type ProductCardProps = {
    product: Product;
    index: number;
    colorPrimary?: string;
    onSelect: (product: Product) => void;
    onQuickView?: (product: Product) => void;
    cta?: boolean

};

/* ----------------- Component ----------------- */
export default function ProductCard({
    cta = true,
    product,
    index,
    colorPrimary = "#196063",
    onSelect,
    onQuickView,
}: ProductCardProps) {
    const slug = product.slug || product.id.toString();
    const img =
        (typeof product.image_url === "string" && product.image_url) ||
        (Array.isArray(product.images) &&
            (typeof product.images[0] === "string"
                ? product.images[0]
                : product.images[0]?.url)) ||
        "/images/boston-mauve.png";

    const discount =
        product.old_price && product.old_price > product.price
            ? (
                ((product.old_price - product.price) / product.old_price) *
                100
            ).toFixed(0)
            : null;

    return (
        <div
            key={slug}
            id={`item-${index}`}
            className="carousel-item w-[90%] relative sm:w-[48%] md:w-[31%] lg:w-[23%] flex-none"
        >
            <motion.div
                aria-label={`Voir ${product.name}`}
                className="group relative flex flex-col rounded-3xl border border-neutral-100 bg-white overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 w-full"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
            >
                {/* Image + Badge */}
                <a
                    href="#product-showcase-anchor"
                    onClick={(e) => {
                        e.preventDefault();
                        onSelect(product);
                    }}
                >
                    <div className="size-full relative">
                        <img
                            src={img}
                            alt={product.name}
                            className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {discount && (
                            <div className="absolute bg-black text-white w-fit px-2 py-1 bottom-0 left-0 m-2 text-xs font-bold flex justify-center items-center gap-1 rounded">
                                <Tag fill="white" size={12} />
                                Jusqu'à -{discount}%
                            </div>
                        )}
                    </div>
                </a>

                {/* Content */}
                <div className="flex-1 p-4 flex text-center flex-col justify-between">
                    <a
                        href="#product-showcase-anchor"
                        onClick={(e) => {
                            e.preventDefault();
                            onSelect(product);
                        }}
                    >
                        <h4 className="text-sm sm:text-xl font-semibold text-neutral-900 line-clamp-1">
                            {product.name}
                        </h4>

                        {/* Avis style Trustpilot */}
                        <div className="flex justify-center items-center gap-2 mt-2 text-xl">
                            <Stars
                                value={product.rating ?? 5}
                                size={14}
                                color="white"
                                emptyColor="rgba(255,255,255,0.3)"
                                gapClass="gap-1"
                            />
                            <span className="text-neutral-900 font-medium">
                                {(product.rating ?? 5).toFixed(1)}
                            </span>
                            <span className="text-neutral-400">|</span>
                            <span className="text-neutral-900 font-medium">
                                {product.review_count === 0 ? (Math.random() * (100 - 0) + 0).toFixed(0) : product.review_count}
                            </span>
                        </div>

                        {/* Prix */}
                        <div className="flex items-center justify-center gap-2 mt-1">
                            <p className="text-xl font-semibold text-neutral-900">
                                {formatEUR(product.price)}
                            </p>
                            {product.old_price && product.old_price > product.price && (
                                <p className="text-sm text-neutral-500 line-through">
                                    {formatEUR(product.old_price)}
                                </p>
                            )}
                        </div>
                    </a>

                    {/* CTA */}
                    {cta && <div
                        onClick={(e) => {
                            e.preventDefault();
                            onQuickView ? onQuickView(product) : onSelect(product);
                        }}
                        className="mt-4 cursor-pointer flex justify-center w-full"
                    >
                        <span className="inline-flex bg-black items-center justify-center rounded-box w-full px-4 py-3 text-sm font-medium text-white shadow-sm transition-opacity group-hover:opacity-100 opacity-90">
                            Choisir des options
                        </span>
                    </div>}
                </div>
            </motion.div>
        </div>
    );
}
