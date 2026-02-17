"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

export default function TrackTikTokView() {
  const pathname = usePathname();
  const search = useSearchParams();
  const lastUrl = useRef<string>("");

  useEffect(() => {
    const url = pathname + (search ? `?${search.toString()}` : "");
    if (
      typeof window !== "undefined" &&
      typeof window.ttq === "object" &&
      typeof window.ttq.track === "function"
    ) {
      if (url !== lastUrl.current) {
        window.ttq.track("PageView");
        lastUrl.current = url;
      }
    }
  }, [pathname, search]);

  return null;
}
