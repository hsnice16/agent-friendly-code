import { useEffect, useRef } from "react";
import { SPONSOR_SLOTS } from "@/lib/sponsors/config";
import type { PublicSlot } from "@/lib/sponsors/slots";
import { FieldError, Required } from "./FormField";

const SLOTS = Array.from({ length: SPONSOR_SLOTS }, (_, i) => i + 1);

type Props = {
  /** Null until loaded. */
  slots: PublicSlot[] | null;
  selected: number | null;
  /** Slots the server refused: another buyer's hold isn't in the public list, so they'd still look open. */
  refused: number[];
  error?: string;
  onPick: (slot: number) => void;
};

export function SlotPicker({ slots, selected, refused, error, onPick }: Props) {
  const ref = useRef<HTMLFieldSetElement>(null);
  // The error comes from the server after the button, a screen below on a phone, was pressed.
  useEffect(() => {
    if (!error) return;
    ref.current?.scrollIntoView({ block: "start" });
    ref.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true });
  }, [error]);

  return (
    <fieldset ref={ref} className="m-0 scroll-mt-20 border-0 p-0" aria-describedby={error ? "slot-error" : undefined}>
      <legend className="mb-1.5 text-[13px] font-medium text-ink">
        Slot <Required />
      </legend>
      <div className="grid grid-cols-4 gap-2">
        {SLOTS.map((n) => {
          const taken = refused.includes(n) || (slots ? !slots[n - 1]?.open : false);
          return (
            <label key={n} className="slot-option" data-taken={taken || undefined}>
              <input
                type="radio"
                name="slot"
                value={n}
                checked={selected === n}
                disabled={taken || !slots}
                required
                onChange={() => onPick(n)}
                className="sr-only"
              />
              {/* One line box, so the number and "Taken" share a baseline. */}
              <span>
                {n}
                {taken && <span className="text-[11.5px] font-normal">&nbsp;· Taken</span>}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id="slot" message={error} />
    </fieldset>
  );
}
