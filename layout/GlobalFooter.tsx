// components/templates/BirkBoston/FooterSection.tsx
'use client';

import PaymentMethods from '@/components/payment-methods';
import { Truck, CreditCard, CheckCircle, Users } from 'lucide-react';
import PaymentMethodsSolena from '../section/PaymentMethodsSolena';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function GlobalFooter() {

    const router = useRouter();

    const navigateTo = (path: string) => {

        if (typeof window !== "undefined") {
            // window.location.reload()
            if (
                window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
            ) {
                console.log("Nous sommes en local !");
                window.location.href = "/dashboard/solena/home#" + path
            } else {
                console.log("Nous sommes en ligne !");
                window.location.href = "/fr/home#" + path
            }
        }
    }

    return (
        <footer className="bg-black text-white font-sans mt-12">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Colonne gauche : logo et présentation */}
                <div className="space-y-4">
                    <div>
                        <img
                            alt="Logo"
                            width={167}
                            height={24}
                            className="object-contain filter -translate-x-9 invert brightness-200"
                            src="https://ztyghyiktvpyprgvjrvb.supabase.co/storage/v1/object/public/shop-logos/shop-logos/5f737f6e-b8bb-4c34-9b30-82c3c09df50c/logo-solena.svg"
                        />
                    </div>
                    <p className="text-white/80 text-sm">
                        Marchez avec élégance, vivez avec confort.
                    </p>
                    <p className="text-white/80 text-sm">Tout cela, c’est grâce à vous !</p>
                    <div className=' flex justify-start'>
                        <PaymentMethodsSolena />
                    </div>
                </div>

                {/* Colonne centrale : liens utiles */}
                <div className="space-y-4">
                    <h3 className="text-sm sm:text-base font-bold mb-2 tracking-widest uppercase">
                        Liens utiles
                    </h3>
                    <ul className="space-y-2 text-white/80 text-sm">
                        <li onClick={() => {
                            navigateTo('faq')
                        }} className="hover:text-white cursor-pointer">FAQ</li>
                        <li onClick={() => {
                            navigateTo('terms')
                        }} className="hover:text-white cursor-pointer">Conditions Générales de Vente</li>
                        <li onClick={() => {
                            navigateTo('legal')
                        }} className="hover:text-white cursor-pointer">Mentions légales</li>
                    </ul>
                </div>

                {/* Colonne droite : contact et avantages */}
                <div className="space-y-4">
                    <h3 className="text-sm sm:text-base font-bold mb-2 tracking-widest uppercase">
                        Nous contacter
                    </h3>
                    <p className="text-white/80 text-sm">contact@solena-paris.com</p>
                    <ul className="space-y-2 text-white/80 text-sm">
                        <li className='flex items-center gap-2'><Truck /> Livraison rapide offerte</li>
                        <li className='flex items-center gap-2'><CreditCard /> Paiement sécurisé</li>
                        <li className='flex items-center gap-2'><CheckCircle /> Satisfait ou remboursé 14j</li>
                        <li className='flex items-center gap-2'><Users /> 80000+ clients conquis</li>
                    </ul>
                    <div className="mt-4 p-4 bg-white/10 rounded-md text-xs sm:text-sm flex flex-col gap-2">
                        <span>Une question ou un souci avec votre commande ?</span>
                        <span className="font-bold">
                            Appelez-nous au <a href="tel:+33123456789">+33 1 89 70 37 08</a>
                        </span>
                        <span className="text-white/60">Notre équipe s’occupe de vous.</span>
                    </div>
                </div>
            </div>

            <div className="border-t border-white/10 p-5 md:px-20 flex flex-col md:flex-row justify-between items-center gap-4">
                <p className="text-white/70 text-xs sm:text-sm">
                    © {new Date().getFullYear()} Soléna. Tous droits réservés.
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {['Politique de confidentialité', 'Conditions d’utilisation', 'Accessibilité'].map((t) => (
                        <span
                            key={t}
                            className="text-white/70 text-xs sm:text-sm hover:text-white cursor-pointer transition-colors"
                        >
                            {t}
                        </span>
                    ))}
                </div>
            </div>
        </footer>
    );
}
