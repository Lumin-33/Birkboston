// components/language-switcher.tsx
"use client";

import {usePathname, useRouter} from "next/navigation";

export function LanguageSwitcherInline() {
  const pathname = usePathname() || "/";
  const router = useRouter();

  function setLocale(next: "fr" | "en") {
    // Dashboard: jamais de préfixe locale
    if (pathname.startsWith("/dashboard")) {
      router.push(pathname);
      return;
    }
    const [_, maybeLocale, ...rest] = pathname.split("/");
    let newPath = "";
    if (maybeLocale === "fr" || maybeLocale === "en") {
      newPath = `/${next}/${rest.join("/")}`;
    } else {
      newPath = `/${next}${pathname === "/" ? "" : pathname}`;
    }
    router.push(newPath);
  }

  const isEN = pathname.startsWith("/en/") || pathname === "/en";
  return (
    <div className="inline-flex items-center gap-2 text-white select-none">
      <button
        onClick={() => setLocale("fr")}
        className={`font-medium ${!isEN ? "opacity-100" : "opacity-70 hover:opacity-100"}`}
      >
        FR
      </button>
      <span aria-hidden className="opacity-50">|</span>
      <button
        onClick={() => setLocale("en")}
        className={`font-medium ${isEN ? "opacity-100" : "opacity-70 hover:opacity-100"}`}
      >
        EN
      </button>
    </div>
  );
}
