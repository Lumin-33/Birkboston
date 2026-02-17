"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id?: string;
  children?: Category[];
}

interface MobileCategoryMenuProps {
  locale: string;
}

export function MobileCategoryMenu({ locale }: MobileCategoryMenuProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`/api/categories`);
        const json = await res.json();
        setCategories(json.categories || []);
      } catch (error) {
        console.error("Erreur chargement catégories:", error);
      }
    };

    fetchCategories();
  }, []);

  const parentCategories = categories.filter((cat) => !cat.parent_id);
  const getChildren = (id: string) => categories.filter((c) => c.parent_id === id);

  return (
    <nav className="space-y-2">
      {parentCategories.map((parent) => (
        <div key={parent.id}>
          <button
            className="flex justify-between w-full text-left text-md font-medium py-2"
            onClick={() =>
              setOpenCategory(openCategory === parent.id ? null : parent.id)
            }
          >
            {parent.name}
            <ChevronRight
              className={`w-4 h-4 transition-transform ${
                openCategory === parent.id ? "rotate-90" : ""
              }`}
            />
          </button>
          {openCategory === parent.id && (
            <div className="pl-4 text-sm space-y-1">
              {getChildren(parent.id).map((child) => (
                <Link
                  key={child.id}
                  href={`/${locale}/categories/${child.slug}`}
                  className="block text-sm text-gray-700 hover:text-black"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
