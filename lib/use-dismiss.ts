import { type RefObject, useEffect } from "react";

/** Closes an open menu on Escape, a press outside it, or focus moving out. `setOpen` must be stable. */
export function useDismiss(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  trigger: RefObject<HTMLElement | null>,
  setOpen: (open: false) => void,
): void {
  useEffect(() => {
    const el = root.current;
    if (!open || !el) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) setOpen(false);
    };
    const onFocusOut = (e: FocusEvent) => {
      // Null in Safari when a button or link is pressed: closing then would undo the press.
      const to = e.relatedTarget as Node | null;
      if (to && !el.contains(to)) setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    // Not mousedown: iOS sends none for a tap on plain page.
    document.addEventListener("pointerdown", onDown);
    el.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      el.removeEventListener("focusout", onFocusOut);
    };
  }, [open, root, trigger, setOpen]);
}
