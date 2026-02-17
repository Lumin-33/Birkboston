'use client';

import React from 'react';

export default function PromoBanner() {
  const promoText = "⚡ Déstockage jusqu'à -70% sur tout le site | -30% sur le 2e article | ";

  return (
    <div className="w-full bg-black text-white text-xs md:text-sm overflow-hidden">
      <div className="relative h-10 flex items-center">
        <div className="flex animate-scroll">
          <span className="whitespace-nowrap font-medium px-4">
            {promoText}
          </span>
          <span className="whitespace-nowrap font-medium px-4">
            {promoText}
          </span>
          <span className="whitespace-nowrap font-medium px-4">
            {promoText}
          </span>
          <span className="whitespace-nowrap font-medium px-4">
            {promoText}
          </span>
        </div>
      </div>
      
      <style jsx>{`
        @keyframes scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-25%);
          }
        }
        
        .animate-scroll {
          animation: scroll 15s linear infinite;
        }
      `}</style>
    </div>
  );
}