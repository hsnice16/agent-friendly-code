"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

/** What a visitor typed before the page hydrated: the box keeps it, but React's state never heard of it. */
export function useEarlyInput(ref: RefObject<HTMLInputElement | null>, onTyped: (value: string) => void) {
  const handler = useRef(onTyped);
  useLayoutEffect(() => {
    if (ref.current?.value) handler.current(ref.current.value);
  }, [ref]);
}
