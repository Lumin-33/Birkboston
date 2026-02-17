// components/dashboard/create-shop-steps/DomainStep.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Globe, Check, AlertCircle } from "lucide-react";

type DomainStepProps = {
  value: string;
  slug: string;
  onChange: (domain: string) => void;
  onNext: () => void;
  onPrev: () => void;
};

export function DomainStep({ value, slug, onChange, onNext, onPrev }: DomainStepProps) {
  const [useCustomDomain, setUseCustomDomain] = useState(!!value);
  const defaultDomain = `${slug}.vercel.app`;

  const handleContinue = () => {
    if (!useCustomDomain) {
      onChange(""); // Pas de domaine custom = Vercel auto
    }
    onNext();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="text-center">
        <Globe className="w-12 h-12 mx-auto mb-3 text-[#13C49B]" />
        <h2 className="text-2xl font-bold">Domaine de la boutique</h2>
        <p className="text-gray-600 mt-2">
          Choisissez comment votre boutique sera accessible
        </p>
      </div>

      {/* Option 1: Domaine Vercel automatique */}
      <div
        onClick={() => setUseCustomDomain(false)}
        className={`
          p-4 border-2 rounded-lg cursor-pointer transition-all
          ${!useCustomDomain 
            ? "border-[#13C49B] bg-[#E6FAF4]" 
            : "border-gray-200 hover:border-gray-300"
          }
        `}
      >
        <div className="flex items-start gap-3">
          <div className="mt-1">
            {!useCustomDomain ? (
              <Check className="w-5 h-5 text-[#13C49B]" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded-full" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Domaine Vercel automatique</h3>
            <p className="text-sm text-gray-600 mt-1">
              Votre boutique sera accessible sur :
            </p>
            <code className="block mt-2 px-3 py-2 bg-gray-100 rounded text-sm font-mono">
              {defaultDomain}
            </code>
            <p className="text-xs text-gray-500 mt-2">
              ✅ Gratuit • ✅ SSL automatique • ✅ Déploiement instant
            </p>
          </div>
        </div>
      </div>

      {/* Option 2: Domaine personnalisé */}
      <div
        onClick={() => setUseCustomDomain(true)}
        className={`
          p-4 border-2 rounded-lg cursor-pointer transition-all
          ${useCustomDomain 
            ? "border-[#13C49B] bg-[#E6FAF4]" 
            : "border-gray-200 hover:border-gray-300"
          }
        `}
      >
        <div className="flex items-start gap-3">
          <div className="mt-1">
            {useCustomDomain ? (
              <Check className="w-5 h-5 text-[#13C49B]" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded-full" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Domaine personnalisé</h3>
            <p className="text-sm text-gray-600 mt-1">
              Utilisez votre propre nom de domaine
            </p>
            
            {useCustomDomain && (
              <div className="mt-3 space-y-2">
                <Input
                  type="text"
                  placeholder="ex: ma-boutique.com"
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  className="font-mono"
                />
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded text-xs">
                  <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div className="text-blue-800">
                    <strong>Important :</strong> Vous devrez configurer les DNS de votre domaine
                    pour pointer vers Vercel après le déploiement.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-3 pt-4">
        <Button
          variant="outline"
          onClick={onPrev}
          className="flex-1"
        >
          Retour
        </Button>
        <Button
          onClick={handleContinue}
          disabled={useCustomDomain && !value}
          className="flex-1 bg-[#13C49B] hover:bg-[#159e7d]"
        >
          Continuer
        </Button>
      </div>
    </motion.div>
  );
}
