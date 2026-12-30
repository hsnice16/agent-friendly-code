"use client";

import { CaretDown, MagnifyingGlass } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState, useTransition } from "react";

import { track } from "@/lib/analytics-events";
import { REGISTRIES, type Registry } from "@/lib/clients/registries";
import { useEarlyInput } from "@/lib/use-early-input";
import { usePageRestored } from "@/lib/use-page-restored";
import { packagePath } from "@/lib/utils/package-path";

export function PackageLookupForm() {
  const router = useRouter();
  const [registry, setRegistry] = useState<Registry>("npm");
  const [name, setName] = useState("");
  const [leaving, startLeaving] = useTransition();
  const [restored, setRestored] = useState(false);
  const pending = leaving && !restored;
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, setName);
  // An unknown package is a full page load, so Back can restore this one mid-submit.
  usePageRestored(() => setRestored(true));

  const trimmed = name.trim();
  const canSubmit = trimmed.length > 0 && !pending;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }
    track({ name: "package_lookup", registry });
    setRestored(false);
    startLeaving(() => router.push(packagePath(registry, trimmed)));
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      <div className="relative w-full sm:w-auto">
        <label htmlFor="package-registry" className="sr-only">
          Registry
        </label>
        <select
          value={registry}
          id="package-registry"
          onChange={(e) => setRegistry(e.target.value as Registry)}
          className="field w-full appearance-none pr-8! cursor-pointer sm:w-auto"
        >
          {REGISTRIES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <CaretDown
          size={11}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>

      <label htmlFor="package-name" className="sr-only">
        Package name
      </label>
      {/* Not `disabled` while pending, here or on the button: that drops keyboard focus. */}
      <input
        ref={input}
        type="text"
        value={name}
        readOnly={pending}
        id="package-name"
        autoComplete="off"
        spellCheck={false}
        placeholder="package name"
        onChange={(e) => setName(e.target.value)}
        className="field w-full sm:flex-1"
      />

      <button
        type="submit"
        disabled={!pending && !trimmed}
        aria-disabled={pending}
        className="btn-primary w-full sm:w-auto"
      >
        <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
        {pending ? "Looking up…" : "Look up"}
      </button>
      <p role="status" className="sr-only">
        {pending ? "Looking up the package." : ""}
      </p>
    </form>
  );
}
