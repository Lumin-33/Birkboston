// LoaderPulse.tsx
import { useEffect, useRef } from "react";
import gsap from "gsap";

export function LoaderPulse() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { scale: 1 },
        { scale: 1.22, repeat: -1, yoyo: true, duration: 0.5, ease: "power1.inOut" }
      );
    }
    return () => gsap.killTweensOf(ref.current);
  }, []);
  return (
    <div ref={ref} className="inline-block align-middle">
      <svg className="animate-spin mr-2 h-5 w-5 text-[#13C49B]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#13C49B" strokeWidth="4"></circle>
        <path className="opacity-75" fill="#13C49B" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
      </svg>
    </div>
  );
}
