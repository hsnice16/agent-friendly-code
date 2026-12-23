"use client";

import { useEffect, useRef } from "react";

/** Back from another site restores the page as it was left, with its button still "sending". */
export function usePageRestored(onRestored: () => void) {
  const handler = useRef(onRestored);
  handler.current = onRestored;
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && handler.current();
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
}
