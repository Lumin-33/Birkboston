"use client";

import { Truck, ShieldCheck, RotateCcw, Lock } from "lucide-react";

export default function DeliveryAndGuarantees() {
    return (
        <section className="bg-white">
            {/* --- Section Livraison Europe --- */}
            <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center py-16 px-6">

                {/* Image */}
                <div className="flex justify-center">
                    <img
                        src="/images/ChatGPT Image 26 août 2025, 06_59_51.png" // à remplacer par ton image
                        alt="Livraison partout en Europe"
                        className="rounded-xl size-full  object-cover"
                    />
                </div>

                {/* Texte */}
                <div className="space-y-6 md:p-10">
                    <h2 className="text-2xl md:text-4xl font-bold leading-tight">
                        Votre style livré partout en Europe
                    </h2>
                    <p className="text-gray-600 text-lg">
                        Profitez d’une livraison rapide et fiable, où que vous soyez en Europe.
                        Nos équipes veillent à ce que vos commandes arrivent dans les délais
                        avec le plus grand soin.
                    </p>
                    {/* <button className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition">
                        Découvrir nos collections
                    </button> */}
                </div>


            </div>

            {/* --- Section Avantages / Garanties --- */}
            <div className="bg-gray-50 py-12">
                <div className="max-w-6xl mx-auto grid sm:grid-cols-2 md:grid-cols-4 gap-8 px-6 text-center">
                    {/* Livraison rapide */}
                    <div className="flex flex-col items-center">
                        <Truck className="w-10 h-10 text-black" />
                        <h3 className="mt-4 font-semibold text-lg">Livraison rapide</h3>
                        <p className="text-gray-600 text-sm">
                            Expédition partout en Europe sous 2 à 5 jours ouvrés.
                        </p>
                    </div>

                    {/* Qualité garantie */}
                    <div className="flex flex-col items-center">
                        <ShieldCheck className="w-10 h-10 text-black" />
                        <h3 className="mt-4 font-semibold text-lg">Qualité garantie</h3>
                        <p className="text-gray-600 text-sm">
                            Produits authentiques et contrôlés avec soin.
                        </p>
                    </div>

                    {/* Retours faciles */}
                    <div className="flex flex-col items-center">
                        <RotateCcw className="w-10 h-10 text-black" />
                        <h3 className="mt-4 font-semibold text-lg">Retours faciles</h3>
                        <p className="text-gray-600 text-sm">
                            Retour gratuit sous 14 jours après réception.
                        </p>
                    </div>

                    {/* Paiement sécurisé */}
                    <div className="flex flex-col items-center">
                        <Lock className="w-10 h-10 text-black" />
                        <h3 className="mt-4 font-semibold text-lg">Paiement sécurisé</h3>
                        <p className="text-gray-600 text-sm">
                            Transactions protégées par cryptage SSL.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
