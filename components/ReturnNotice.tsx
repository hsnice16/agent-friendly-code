"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * What a buyer back from checkout reads first. The return lands at the top of a sales
 * page, a full screen above it on a phone, so it brings itself into view.
 */
export function ReturnNotice({ role, children }: { role: "status" | "alert"; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start" });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    // No focus ring: it is focused for screen readers, and isn't a control.
    <div ref={ref} role={role} tabIndex={-1} className="callout scroll-mt-20 outline-none! text-[14px] text-ink-dim">
      {children}
    </div>
  );
}
