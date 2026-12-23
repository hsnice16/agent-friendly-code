"use client";

import { Pause, Play } from "@phosphor-icons/react";

/** Touch has no hover to stop the strip with. */
export function MarqueePauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  const Icon = paused ? Play : Pause;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? "Play sponsors" : "Pause sponsors"}
      className="tap-target ml-2 inline-flex cursor-pointer align-middle hover:text-ink motion-reduce:hidden"
    >
      <Icon size={11} weight="bold" aria-hidden="true" />
    </button>
  );
}
