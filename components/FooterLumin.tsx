// components/FooterLumin.tsx
"use client";
import Image from "next/image";
import { motion } from "framer-motion";

export default function FooterLumin() {
  return (
    <motion.footer
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className="w-full bg-[#17171d] mt-20 text-neutral-200 shadow-[0_-6px_32px_0_rgba(39,60,117,0.13)] border-t-2 border-t-transparent border-gradient-to-r from-[#8cd7f6] via-[#fff0] to-[#eeaeca]"
      style={{
        borderImage: "linear-gradient(90deg,#8cd7f6 10%,#fff0 50%,#eeaeca 90%) 1",
        boxShadow: "0 -6px 32px 0 rgba(39,60,117,0.13)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col items-center">
        {/* Logo + glow au hover */}
        <motion.div
          whileHover={{ scale: 1.06, filter: "drop-shadow(0 0 18px #8cd7f6)" }}
          className="flex flex-col items-center gap-3"
        >
          <Image
            src="/images/logo-lumin.svg"
            alt="Lumin33"
            width={38}
            height={38}
            className="mb-2 transition"
            draggable={false}
            priority
          />
          <div className="font-semibold text-lg tracking-wide">lumin33</div>
          <div className="text-sm text-neutral-400 mb-1 text-center">
            Siège social<br />
            60 rue François 1er, 75008 Paris<br />
            RCS Paris 989 001 888
          </div>
        </motion.div>

        {/* Liens utiles */}
        <nav className="flex flex-col sm:flex-row gap-1 sm:gap-8 my-6">
          <a href="/terms" className="hover:underline transition">Conditions générales</a>
          <a href="/privacy" className="hover:underline transition">Confidentialité</a>
          <a href="/legacy" className="hover:underline transition">Mentions légales</a>
        </nav>

        {/* Contact */}
        <div className="mb-3">
          Contact <a href="mailto:contact@lumin33.fr" className="underline text-[#7dd7f9]">contact@lumin33.fr</a>
        </div>

        {/* Réseaux sociaux */}
        <div className="mb-5">
          <a
            href="https://www.linkedin.com/company/lumin33"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="inline-flex items-center gap-1 text-neutral-300 hover:text-[#7dd7f9] transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" fill="currentColor" viewBox="0 0 24 24"><path d="M19.994 3A2.005 2.005 0 0 1 22 5.006V18.99A2.006 2.006 0 0 1 19.994 21H4.007A2.007 2.007 0 0 1 2 18.99V5.006A2.005 2.005 0 0 1 4.007 3h15.987zM8.337 17.003V10.5H5.673v6.503h2.664zm-1.331-7.48a1.54 1.54 0 1 0 0-3.08 1.54 1.54 0 0 0 0 3.08zm9.661 7.48v-3.337c0-.8-.017-1.834-1.118-1.834-1.12 0-1.292.873-1.292 1.776v3.395h-2.664V10.5h2.559v.892h.036c.356-.67 1.228-1.377 2.529-1.377 2.704 0 3.205 1.779 3.205 4.09v2.898h-2.665z"/></svg>
            LinkedIn
          </a>
        </div>

        <div className="text-xs text-neutral-500 mt-3 text-center">
          © 2025 lumin33. Tous droits réservés.<br />
          Moteur SaaS e-commerce enregistré à Paris.
        </div>
      </div>
    </motion.footer>
  );
}
