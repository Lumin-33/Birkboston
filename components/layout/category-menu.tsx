"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id?: string;
  children?: Category[];
}

export function CategoryMenu({ locale }: { locale: string }) {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch(`/api/categories?locale=${locale}`)
      .then((res) => res.json())
      .then((data) => setCategories(data || []))
      .catch((err) => console.error("Erreur fetch categories :", err));
  }, [locale]);

  if (!categories.length) return null;

  return (
    <>
      {categories.map((cat) =>
        cat.children && cat.children.length > 0 ? (
          <div key={cat.id} className="relative group">
            <button className="flex items-center text-sm font-medium hover:text-black">
              {cat.name}
              <ChevronDown className="ml-1 w-4 h-4" />
            </button>
            <div className="absolute left-0 mt-2 w-48 bg-white border rounded shadow-lg z-50 hidden group-hover:block">
              {cat.children.map((child) => (
                <Link
                  key={child.id}
                  href={`/${locale}/categories/${child.slug}`}
                  className="block px-4 py-2 text-sm hover:bg-gray-100"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <Link
            key={cat.id}
            href={`/${locale}/categories/${cat.slug}`}
            className="text-sm font-medium hover:text-black"
          >
            {cat.name}
          </Link>
        )
      )}
    </>
  );
}
