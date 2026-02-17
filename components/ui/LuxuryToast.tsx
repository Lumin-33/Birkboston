// components/ui/LuxuryToast.tsx
import React from "react";

export function LuxuryToast({
  show,
  message,
  onClose,
  inline = false, // Optionnel : force inline (desktop)
}: {
  show: boolean;
  message: string;
  onClose: () => void;
  inline?: boolean;
}) {
  if (!show) return null;

  // Mobile : fixed bottom. Desktop : inline (relative)
  const baseClass =
    "rounded-2xl bg-white/80 border border-gray-200 shadow-lg px-5 py-3 text-gray-900 font-medium text-base backdrop-blur-sm transition-all duration-300";
  return (
    <>
      {/* Mobile only (fixed bottom) */}
      <div
        className={
          baseClass +
          " fixed z-50 bottom-5 left-1/2 -translate-x-1/2 w-[96vw] max-w-xs flex items-center md:hidden"
        }
        role="status"
      >
        <span className="flex-1 text-center">{message}</span>
        <button
          className="ml-4 rounded-full bg-gray-100 px-2 py-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition"
          aria-label="Fermer"
          onClick={onClose}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" className="inline" fill="none">
            <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {/* Desktop only (inline at top of form) */}
      {inline && (
        <div
          className={
            baseClass +
            " my-4 flex items-center w-full max-w-xl mx-auto hidden md:flex"
          }
          role="status"
        >
          <span className="flex-1 text-center">{message}</span>
          <button
            className="ml-4 rounded-full bg-gray-100 px-2 py-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition"
            aria-label="Fermer"
            onClick={onClose}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" className="inline" fill="none">
              <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
