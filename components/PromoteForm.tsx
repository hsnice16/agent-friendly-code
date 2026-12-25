"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics-events";
import { parseRepoUrl } from "@/lib/repo-url";
import { type CheckoutOutcome, checkoutOutcome } from "@/lib/sponsors/checkout-return";
import { PROMOTE_DAYS, PROMOTE_PRICE_USD, URL_MAX } from "@/lib/sponsors/config";
import { useEarlyInput } from "@/lib/use-early-input";
import { useMounted } from "@/lib/use-mounted";
import { usePageRestored } from "@/lib/use-page-restored";
import { CONTACT_EMAIL } from "@/lib/version";
import { PaymentTerms } from "./AdvertiseNotices";
import { Field } from "./FormField";
import { ReturnNotice } from "./ReturnNotice";

type Status = "idle" | "sending" | "cancelled" | CheckoutOutcome;

/** `open` is false until the Dodo env vars, DODO_PROMOTE_PRODUCT_ID included, are set. */
export function PromoteForm({ open }: { open: boolean }) {
  const id = useId();
  const [repo, setRepo] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Not about the repo typed in: a limit, an outage, a lost connection.
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const input = useRef<HTMLInputElement>(null);
  const mounted = useMounted();
  const landing = useRef<URLSearchParams | null>(null);

  useEffect(() => {
    landing.current ??= new URLSearchParams(window.location.search);
    const params = landing.current;
    const prefill = params.get("repo");
    if (prefill && !input.current?.value) setRepo(prefill.slice(0, URL_MAX));
    if (params.get("promote") === "done") {
      const outcome = checkoutOutcome(params);
      setStatus(outcome);
      track({ name: "promote_checkout_return", outcome });
    }
    if (params.get("promote") === "cancelled") setStatus("cancelled");
    if (params.has("promote")) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.hash}`);
    }
  }, []);

  usePageRestored(() => setStatus((s) => (s === "sending" ? "idle" : s)));
  useEarlyInput(input, setRepo);

  if (status === "paid" || status === "pending") {
    return (
      <ReturnNotice role="status">
        <p className="m-0 text-[15px] font-semibold text-ink">
          {status === "paid" ? "Payment received. Thank you!" : "Back from checkout."}
        </p>
        <p className="m-0 mt-1.5 text-[14px] text-ink-dim">
          {status === "paid"
            ? `Your repo shows on the boards within a few minutes, for ${PROMOTE_DAYS} days.`
            : "If you completed the payment, your repo shows on the boards within a few minutes."}{" "}
          Dodo Payments emails your receipt. If it doesn&apos;t appear, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="prose-link">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </ReturnNotice>
    );
  }

  const ready = open && repo.trim().length > 0 && status !== "sending";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    setFailure(null);

    if (!parseRepoUrl(repo.trim())) {
      setError("Paste a GitHub, GitLab or Bitbucket repo link.");
      return;
    }
    setStatus("sending");
    setError(null);
    const body = new FormData();
    body.set("repo", repo.trim());
    try {
      const res = await fetch("/api/promoted/checkout", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { error?: string; checkoutUrl?: string };
      if (!mounted.current) return;
      if (data.checkoutUrl) {
        track({ name: "promote_checkout" });
        window.location.assign(data.checkoutUrl);
        return;
      }
      const message = data.error ?? "Checkout couldn't start. Try again in a minute.";
      if (res.status === 400) setError(message);
      else setFailure(message);
    } catch {
      setFailure("Couldn't reach the server. Try again.");
    }
    setStatus("idle");
  }

  return (
    <form onSubmit={submit} className="grid max-w-[440px] gap-4" noValidate>
      {status === "failed" && (
        <ReturnNotice role="alert">
          The payment didn&apos;t go through, so nothing was charged. Try again below.
        </ReturnNotice>
      )}
      {status === "cancelled" && (
        <ReturnNotice role="status">
          You left checkout, so nothing was charged. Your repo is still filled in.
        </ReturnNotice>
      )}
      <Field id={id} label="Repo" hint="GitHub, or a GitLab / Bitbucket repo on the board" error={error ?? undefined}>
        <input
          ref={input}
          id={id}
          type="url"
          required
          maxLength={URL_MAX}
          inputMode="url"
          placeholder="https://github.com/owner/name"
          value={repo}
          readOnly={status === "sending"}
          onChange={(e) => {
            setRepo(e.target.value);
            setError(null);
            setFailure(null);
          }}
          className="field w-full"
          {...(error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {})}
        />
      </Field>
      {failure && (
        <p role="alert" className="callout m-0 text-[14px] text-ink-dim">
          {failure}
        </p>
      )}
      <div>
        <button
          type="submit"
          className="btn-primary text-balance"
          disabled={!ready && status !== "sending"}
          aria-disabled={status === "sending"}
        >
          {!open ? (
            "Promotions open soon"
          ) : status === "sending" ? (
            "Scoring your repo…"
          ) : (
            <>
              Continue to payment<span className="max-sm:hidden"> ·</span> ${PROMOTE_PRICE_USD} for {PROMOTE_DAYS} days
            </>
          )}
        </button>
        {open && status === "sending" && (
          <p className="m-0 mt-2 text-[12.5px] text-muted">
            A repo that isn&apos;t on the board yet is scored first; that can take up to a minute.
          </p>
        )}
        <PaymentTerms />
      </div>
    </form>
  );
}
