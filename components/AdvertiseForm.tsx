"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics-events";
import { LOGO_MAX_BYTES, LOGO_TYPES, NAME_MAX, SPONSOR_SLOTS, TAGLINE_MAX, URL_MAX } from "@/lib/sponsors/config";
import type { PublicSlot } from "@/lib/sponsors/slots";
import { type FieldErrors, LOGO_MAX_SIDE, logoError, validateFields } from "@/lib/sponsors/validate";

import { CheckoutReturn, PayButton, SlotsFull } from "./AdvertiseNotices";
import { Field, FieldError, Required } from "./FormField";
import { SponsorPreview } from "./SponsorPreview";

const SLOTS = Array.from({ length: SPONSOR_SLOTS }, (_, i) => i + 1);

type Status = "idle" | "sending" | "paid" | "pending" | "failed";

/** `open` is false until the Dodo keys are set: the form still previews, but can't pay. */
export function AdvertiseForm({ open }: { open: boolean }) {
  const ids = { name: useId(), tagline: useId(), url: useId(), logo: useId() };
  const [slots, setSlots] = useState<PublicSlot[] | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [url, setUrl] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [hold, setHold] = useState("");
  // Kept from the first read: the URL is cleaned below, and a second run of the effect
  // (React's dev double-run, or a remount) would otherwise see it empty.
  const landing = useRef<URLSearchParams | null>(null);
  const started = useRef(false);

  // Read on mount: the page is static, so the query string never reaches the server.
  useEffect(() => {
    landing.current ??= new URLSearchParams(window.location.search);
    const params = landing.current;
    // Dodo appends `status` to the return URL. Only an explicit failure says no charge went through;
    // a missing or unfamiliar value gets the hedged message rather than a wrong one.
    if (params.get("checkout") === "done") {
      const s = params.get("status");
      const outcome = s === "succeeded" ? "paid" : s === "failed" || s === "cancelled" ? "failed" : "pending";
      setStatus(outcome);
      track({ name: "advertise_checkout_return", outcome });
    }
    const wanted = Number(params.get("slot"));
    // Not after a checkout: if the payment cleared but its webhook hasn't landed, resending the
    // hold would release the paid booking and the webhook would refund it.
    if (params.get("checkout") !== "done") setHold(params.get("hold") ?? "");
    // Dodo's ids stay out of analytics page URLs and out of a later reload.
    if (params.has("checkout") || params.has("hold")) window.history.replaceState(null, "", window.location.pathname);
    // Back from checkout restores this page from the back-forward cache, button still "sending".
    const reset = (e: PageTransitionEvent) => e.persisted && setStatus("idle");
    window.addEventListener("pageshow", reset);
    fetch("/api/sponsors")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PublicSlot[]) => {
        if (data.length !== SPONSOR_SLOTS) return setError("Couldn't load the slots. Refresh to try again.");
        setSlots(data);
        const free = data.filter((s) => s.open).map((s) => s.slot);
        setSlot(free.includes(wanted) ? wanted : (free[0] ?? null));
      })
      .catch(() => setError("Couldn't load the slots. Refresh to try again."));
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => () => void (logoUrl && URL.revokeObjectURL(logoUrl)), [logoUrl]);

  if (status === "pending" || status === "paid") return <CheckoutReturn paid={status === "paid"} />;

  // The same checks the server runs, so the button only wakes for a form it will accept.
  const fieldErrors = validateFields({ slot: slot ?? 0, name: name.trim(), tagline: tagline.trim(), url: url.trim() });
  const logoProblem = logo ? logoError(logo.size, logo.type) : "Add a logo.";
  if (logoProblem) fieldErrors.logo = logoProblem;
  const ready = open && Object.keys(fieldErrors).length === 0 && status !== "sending";
  // Shown once a field has been left, or the server disagreed; never on an untouched form.
  const shown = (k: keyof FieldErrors) => serverErrors[k] ?? (touched[k] ? fieldErrors[k] : undefined);
  const leave = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));
  // A server error is about the value that was sent; once edited, the client checks take over.
  const edited = (k: keyof FieldErrors) => setServerErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  const invalid = (k: keyof FieldErrors, id: string) =>
    shown(k) ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || !slot || !logo) return;
    setStatus("sending");
    setServerErrors({});
    setError(null);
    const body = new FormData();
    body.set("slot", String(slot));
    body.set("name", name.trim());
    body.set("tagline", tagline.trim());
    body.set("url", url.trim());
    body.set("logo", logo);
    if (hold) body.set("hold", hold);
    try {
      const res = await fetch("/api/sponsors/checkout", { method: "POST", body });
      const data = (await res.json()) as { errors?: FieldErrors; error?: string; checkoutUrl?: string };
      if (data.checkoutUrl) {
        track({ name: "advertise_checkout", slot });
        window.location.assign(data.checkoutUrl);
        return;
      }
      setServerErrors(data.errors ?? {});
      setError(data.error ?? null);
      // A slot error means someone else just took it; without a refetch it still looks open.
      if (data.errors?.slot) {
        const fresh = (await fetch("/api/sponsors")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)) as PublicSlot[] | null;
        if (fresh?.length === SPONSOR_SLOTS) setSlots(fresh);
      }
    } catch {
      setError("Couldn't reach the server. Try again.");
    }
    setStatus("idle");
  }

  if (slots && !slots.some((s) => s.open)) return <SlotsFull />;

  return (
    <form
      onSubmit={submit}
      onFocus={() => {
        if (started.current) return;
        started.current = true;
        track({ name: "advertise_form_start" });
      }}
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,280px)]"
      noValidate
    >
      <div className="grid max-w-[440px] gap-4">
        {status === "failed" && (
          <p role="alert" className="callout m-0 text-[14px] text-ink-dim">
            The payment didn&apos;t go through, so nothing was charged. Fill the form in again to retry.
          </p>
        )}
        <p className="m-0 text-[12.5px] text-muted">
          All fields are required <Required />.
        </p>

        <fieldset className="m-0 border-0 p-0" aria-describedby={serverErrors.slot ? "slot-error" : undefined}>
          <legend className="mb-1.5 text-[13px] font-medium text-ink">
            Slot <Required />
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {SLOTS.map((n) => {
              const taken = slots ? !slots[n - 1]?.open : false;
              return (
                <label key={n} className="slot-option" data-taken={taken || undefined}>
                  <input
                    type="radio"
                    name="slot"
                    value={n}
                    checked={slot === n}
                    disabled={taken || !slots}
                    required
                    onChange={() => {
                      setSlot(n);
                      edited("slot");
                    }}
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
          <FieldError id="slot" message={serverErrors.slot} />
        </fieldset>

        <Field id={ids.name} label="Name" hint={`up to ${NAME_MAX} characters`} error={shown("name")}>
          <input
            id={ids.name}
            required
            maxLength={NAME_MAX}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              edited("name");
            }}
            onBlur={leave("name")}
            className="field w-full"
            {...invalid("name", ids.name)}
          />
        </Field>

        <Field id={ids.tagline} label="Tagline" hint={`up to ${TAGLINE_MAX} characters`} error={shown("tagline")}>
          <input
            id={ids.tagline}
            required
            maxLength={TAGLINE_MAX}
            value={tagline}
            onChange={(e) => {
              setTagline(e.target.value);
              edited("tagline");
            }}
            onBlur={leave("tagline")}
            className="field w-full"
            {...invalid("tagline", ids.tagline)}
          />
        </Field>

        <Field id={ids.url} label="Link" hint="a public https:// page" error={shown("url")}>
          <input
            id={ids.url}
            type="url"
            required
            maxLength={URL_MAX}
            inputMode="url"
            placeholder="https://"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              edited("url");
            }}
            onBlur={leave("url")}
            className="field w-full"
            {...invalid("url", ids.url)}
          />
        </Field>

        <Field
          id={ids.logo}
          label="Logo"
          hint={`PNG, JPG or WebP, under ${LOGO_MAX_BYTES / 1024} KB and ${LOGO_MAX_SIDE} px a side; square works best`}
          error={shown("logo")}
        >
          {/* Styled as a field: the browser's own file button can't be made to match the other inputs. */}
          <div className="field relative flex w-full items-center gap-3 focus-within:border-accent">
            <input
              id={ids.logo}
              type="file"
              required
              accept={LOGO_TYPES.join(",")}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setLogo(file);
                setLogoUrl(file ? URL.createObjectURL(file) : null);
                setTouched((t) => ({ ...t, logo: true }));
                edited("logo");
              }}
              className="absolute inset-0 cursor-pointer opacity-0"
              {...invalid("logo", ids.logo)}
            />
            <span aria-hidden="true" className="btn-secondary btn-sm shrink-0">
              Choose file
            </span>
            <span aria-hidden="true" className={`truncate text-[14px] ${logo ? "text-ink" : "text-muted"}`}>
              {logo ? logo.name : "No file chosen"}
            </span>
          </div>
        </Field>

        {error && (
          <p role="alert" className="m-0 text-[13px] text-bad">
            {error}
          </p>
        )}

        <PayButton open={open} ready={ready} sending={status === "sending"} />
      </div>

      <SponsorPreview
        name={name.trim()}
        tagline={tagline.trim()}
        logoUrl={logoUrl && !fieldErrors.logo ? logoUrl : null}
      />
    </form>
  );
}
