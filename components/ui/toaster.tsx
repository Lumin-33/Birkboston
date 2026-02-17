'use client';

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useToastStore } from "@/components/ui/use-toast";
import {
  Toast as ToastItem,
  ToastClose,
  ToastDescription,
  ToastTitle,
  ToastViewport,
  ToastProvider as RadixToastProvider,
} from "@/components/ui/toast";

const VIEWPORT_CLASS =
  "fixed top-7 right-7 z-[9999] flex flex-col gap-3 max-w-xs w-full pointer-events-none";

/** Singleton pour éviter plusieurs rendus du Toaster (layout + composants). */
let __TOASTER_MOUNTED__ = false;

function ToasterInner() {
  const { toasts, removeToast } = useToastStore();
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  // Animation à chaque apparition
  useEffect(() => {
    Object.entries(refs.current).forEach(([id, el]) => {
      if (!el) return;
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 32, scale: 0.97 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "power2.out", clearProps: "all" }
      );
    });
  }, [toasts.map((t) => t.id).join(",")]);

  return (
    <RadixToastProvider>
      <div className={VIEWPORT_CLASS}>
        {toasts.map(({ id, title, description, action, ...rest }) => (
          <div
            key={id}
            ref={(el) => {
              refs.current[id] = el;
            }}
            className="pointer-events-auto w-full"
          >
            <ToastItem
              {...(rest as any)} // compat shadcn (variant, etc.)
              onOpenChange={(open) => {
                if (!open) removeToast(id);
              }}
            >
              <div className="grid gap-1">
                {title ? <ToastTitle>{title}</ToastTitle> : null}
                {description ? <ToastDescription>{description}</ToastDescription> : null}
              </div>
              {action}
              <ToastClose />
            </ToastItem>
          </div>
        ))}
      </div>
      <ToastViewport className={VIEWPORT_CLASS} />
    </RadixToastProvider>
  );
}

function Toaster() {
  const firstMountRef = useRef(false);

  // garde synchrone + cleanup pour React StrictMode
  if (!firstMountRef.current) {
    if (__TOASTER_MOUNTED__) {
      // Un autre Toaster est déjà monté → on ne rend rien
      return null;
    }
    __TOASTER_MOUNTED__ = true;
    firstMountRef.current = true;
  }

  useEffect(() => {
    return () => {
      __TOASTER_MOUNTED__ = false;
    };
  }, []);

  return <ToasterInner />;
}

export default Toaster;
export { Toaster };
