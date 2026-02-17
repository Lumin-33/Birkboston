"use client";

import * as React from "react";
import type { ToastActionElement, ToastProps } from "./toast";

const TOAST_TIMEOUT = 5000;

export type ToastVariant = "default" | "destructive" | "success" | "info" | "warning";

export interface Toast extends Omit<ToastProps, "id" | "variant"> {
  id: string;
  title?: string;
  description?: string;
  action?: ToastActionElement;
  /** durée d’affichage (ms) */
  duration?: number;
  /** notre variante élargie (on la mappera côté renderer) */
  variant?: ToastVariant;
}

type ToastContextType = {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextType | undefined>(undefined);

let count = 0;
function genId() {
  return `toast-${++count}`;
}

/* =============== Hooks (fallback safe) =============== */

export function useToastStore(): ToastContextType {
  const ctx = React.useContext(ToastContext);
  if (ctx) return ctx;

  // Fallback : pas de crash si pas de Provider
  const addToastFallback = (toast: Omit<Toast, "id">) => {
    if (typeof window === "undefined") return;
    const evt = new CustomEvent("shadcn-toast", { detail: toast });
    window.dispatchEvent(evt);
  };
  return { toasts: [], addToast: addToastFallback, removeToast: () => {} };
}

/** Hook ergonomique pour déclencher un toast */
export function useToast() {
  return useToastStore().addToast;
}

/* =============== API globale =============== */

export function toast({
  title,
  description,
  duration = TOAST_TIMEOUT,
  variant = "default",
  ...rest
}: {
  title: string;
  description?: string;
  duration?: number;
  variant?: ToastVariant;
}) {
  if (typeof window === "undefined") return;
  const evt = new CustomEvent("shadcn-toast", {
    detail: { title, description, duration, variant, ...rest },
  });
  window.dispatchEvent(evt);
}

/* =============== Provider =============== */

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  React.useEffect(() => {
    function onToast(e: CustomEvent) {
      const t: Toast = { id: genId(), ...(e.detail as Omit<Toast, "id">) };
      setToasts((prev) => [...prev, t]);
      const ms = (t.duration ?? TOAST_TIMEOUT) | 0;
      if (ms > 0) {
        const id = t.id;
        setTimeout(() => {
          setToasts((prev) => prev.filter((x) => x.id !== id));
        }, ms);
      }
    }
   
    window.addEventListener("shadcn-toast", onToast as any);
    return () => {
      
      window.removeEventListener("shadcn-toast", onToast as any);
    };
  }, []);

  const removeToast = (id: string) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  const addToast = (toast: Omit<Toast, "id">) => {
    const t: Toast = { ...toast, id: genId() };
    setToasts((prev) => [...prev, t]);
    const ms = (t.duration ?? TOAST_TIMEOUT) | 0;
    if (ms > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== t.id));
      }, ms);
    }
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
}
