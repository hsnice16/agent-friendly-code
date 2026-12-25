"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics-events";
import { type CheckoutOutcome, checkoutOutcome } from "@/lib/sponsors/checkout-return";
import { NAME_MAX, SPONSOR_SLOTS, TAGLINE_MAX, URL_MAX } from "@/lib/sponsors/config";
import { clearDraft, readDraft, saveDraft } from "@/lib/sponsors/draft";
import type { PublicSlot } from "@/lib/sponsors/slots";
import { type FieldErrors, logoBytesError, logoError, validateFields } from "@/lib/sponsors/validate";
import { useMounted } from "@/lib/use-mounted";
import { usePageRestored } from "@/lib/use-page-restored";

import { CheckoutReturn, PayButton, SlotsFull } from "./AdvertiseNotices";
import { Field, Required } from "./FormField";
import { LogoField } from "./LogoField";
import { ReturnNotice } from "./ReturnNotice";
import { SlotPicker } from "./SlotPicker";
import { SponsorPreview } from "./SponsorPreview";

type Status = "idle" | "sending" | "cancelled" | CheckoutOutcome;

/** `open` is false until the Dodo keys are set: the form still previews, but can't pay. */
export function AdvertiseForm({ open }: { open: boolean }) {
  const ids = { name: useId(), tagline: useId(), url: useId(), logo: useId() };
  const [slots, setSlots] = useState<PublicSlot[] | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [refused, setRefused] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [url, setUrl] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoIssue, setLogoIssue] = useState<string | undefined>();
  const picked = useRef<File | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [hold, setHold] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [restored, setRestored] = useState(false);
  // Kept from the first read: the URL is cleaned below, and React's dev double-run would see it empty.
  const landing = useRef<URLSearchParams | null>(null);
  const started = useRef(false);
  const mounted = useMounted();

  function pickLogo(file: File | null) {
    picked.current = file;
    setLogo(file);
    setLogoUrl(null);
    setLogoIssue(undefined);
    if (!file || logoError(file.size, file.type)) return;
    const show = (issue?: string) => {
      if (picked.current === file) setLogoIssue(issue);
      if (picked.current === file && !issue) setLogoUrl(URL.createObjectURL(file));
    };
    file.arrayBuffer().then(
      (buf) => show(logoBytesError(new Uint8Array(buf))),
      () => show("Couldn't read that file. Choose it again."),
    );
  }

  function loadSlots(wanted: number) {
    setLoadFailed(false);
    fetch("/api/sponsors")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PublicSlot[]) => {
        if (data.length !== SPONSOR_SLOTS) return setLoadFailed(true);
        setSlots(data);
        const free = data.filter((s) => s.open).map((s) => s.slot);
        setSlot(free.includes(wanted) ? wanted : (free[0] ?? null));
      })
      .catch(() => setLoadFailed(true));
  }

  // Read on mount: the page is static, so the query string never reaches the server.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per mount
  useEffect(() => {
    landing.current ??= new URLSearchParams(window.location.search);
    const params = landing.current;
    const returned = params.get("checkout") === "done";
    if (returned) {
      const outcome = checkoutOutcome(params);
      setStatus(outcome);
      if (outcome !== "failed") clearDraft();
      track({ name: "advertise_checkout_return", outcome });
    }
    // Not after a checkout: if the payment cleared but its webhook hasn't landed, resending the
    // hold would release the paid booking and the webhook would refund it.
    const back = returned ? null : params.get("hold");
    if (back) {
      setHold(back);
      setStatus("cancelled");
    }
    // Dodo's ids stay out of analytics page URLs and a later reload. Without Next's state, Back wouldn't change the page.
    if (returned || back) window.history.replaceState(window.history.state, "", window.location.pathname);

    const draft = readDraft();
    setRestored(draft !== null);
    // The boxes first: they hold anything typed before the page hydrated.
    const typed = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value;
    setName(typed(ids.name) || draft?.name || "");
    setTagline(typed(ids.tagline) || draft?.tagline || "");
    setUrl(typed(ids.url) || draft?.url || "");
    pickLogo((document.getElementById(ids.logo) as HTMLInputElement | null)?.files?.[0] ?? null);

    loadSlots(Number(params.get("slot")));
  }, []);

  usePageRestored(() => setStatus((s) => (s === "sending" ? "idle" : s)));

  useEffect(() => () => void (logoUrl && URL.revokeObjectURL(logoUrl)), [logoUrl]);

  if (status === "pending" || status === "paid") return <CheckoutReturn paid={status === "paid"} />;

  // The same checks the server runs, so the button only wakes for a form it will accept.
  const fieldErrors = validateFields({ slot: slot ?? 0, name: name.trim(), tagline: tagline.trim(), url: url.trim() });
  const logoProblem = logo ? (logoError(logo.size, logo.type) ?? logoIssue) : "Add a logo.";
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
    saveDraft({ name, tagline, url });
    const body = new FormData();
    body.set("slot", String(slot));
    body.set("name", name.trim());
    body.set("tagline", tagline.trim());
    body.set("url", url.trim());
    body.set("logo", logo);
    if (hold) body.set("hold", hold);
    try {
      const res = await fetch("/api/sponsors/checkout", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as {
        errors?: FieldErrors;
        error?: string;
        checkoutUrl?: string;
      };
      if (!mounted.current) return;
      if (data.checkoutUrl) {
        track({ name: "advertise_checkout", slot });
        window.location.assign(data.checkoutUrl);
        return;
      }
      setServerErrors(data.errors ?? {});
      setError(data.error ?? (data.errors ? null : "Checkout couldn't start. Try again in a minute."));
      if (data.errors?.slot) {
        setRefused((r) => [...r, slot]);
        setSlot(null);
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
          <ReturnNotice role="alert">
            The payment didn&apos;t go through, so nothing was charged. Check the form and try again.
          </ReturnNotice>
        )}
        {status === "cancelled" && (
          <ReturnNotice role="status">
            You left checkout, so nothing was charged.{restored && " Your text is still here; choose the logo again."}
          </ReturnNotice>
        )}
        <p className="m-0 text-[12.5px] text-muted">
          All fields are required <Required />.
          {restored && status !== "cancelled" && !logo && " We kept your text; choose the logo again."}
        </p>

        <SlotPicker
          slots={slots}
          selected={slot}
          refused={refused}
          error={serverErrors.slot}
          onPick={(n) => {
            setSlot(n);
            edited("slot");
          }}
        />
        {loadFailed && (
          <p role="alert" className="m-0 text-[13px] text-bad">
            Couldn&apos;t load the slots.{" "}
            <button
              type="button"
              className="tap-target cursor-pointer prose-link"
              onClick={() => loadSlots(Number(landing.current?.get("slot")))}
            >
              Try again
            </button>
          </p>
        )}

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

        <LogoField
          id={ids.logo}
          fileName={logo?.name}
          error={shown("logo")}
          invalid={invalid("logo", ids.logo)}
          onPick={(file) => {
            pickLogo(file);
            setTouched((t) => ({ ...t, logo: true }));
            edited("logo");
          }}
        />

        {error && (
          <p role="alert" className="m-0 text-[13px] text-bad">
            {error}
          </p>
        )}

        <PayButton
          open={open}
          ready={ready}
          sending={status === "sending"}
          slotOnly={Object.keys(fieldErrors).join() === "slot"}
        />
      </div>

      <SponsorPreview name={name.trim()} tagline={tagline.trim()} logoUrl={logoUrl} />
    </form>
  );
}
