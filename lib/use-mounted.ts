import { type RefObject, useEffect, useRef } from "react";

/** False once the visitor has left the page, so a request still in flight doesn't navigate them away from the next one. */
export function useMounted(): RefObject<boolean> {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
