"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { type LiveScoreFormPage, track } from "@/lib/analytics-events";
import { findBoardRepo } from "@/lib/board";
import { markSubmitted } from "@/lib/live-score/recents";
import { SUPPORTED_HOSTS } from "@/lib/live-score/supported";
import { parseRepoUrl } from "@/lib/repo-url";
import { loadBoardData } from "@/lib/use-board-data";
import { useEarlyInput } from "@/lib/use-early-input";
import { useMounted } from "@/lib/use-mounted";
import { usePageRestored } from "@/lib/use-page-restored";
import { hostLabel } from "@/lib/utils/format";
import { DRAFT_PARAM } from "@/lib/utils/generator-path";
import { liveScorePath, repoPath } from "@/lib/utils/repo-path";

export function LiveScoreForm({
  page,
  className = "mt-5",
  inputId,
}: {
  page: LiveScoreFormPage;
  className?: string;
  /** Set when a visible `<label>` names the input, so a click on it focuses the field. */
  inputId?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  // A transition, so a click elsewhere that drops this navigation also ends the pending state.
  const [leaving, startLeaving] = useTransition();
  const [restored, setRestored] = useState(false);
  const pending = checking || (leaving && !restored);
  const input = useRef<HTMLInputElement>(null);
  const mounted = useMounted();
  useEarlyInput(input, setValue);
  // A repo that 404s is a full page load, so Back can restore this one mid-submit.
  usePageRestored(() => setRestored(true));

  // The generator's visitor came for the draft, which is well down the result page.
  // A query, not the hash: a board repo's score URL redirects, which drops a hash.
  const query = page === "generator" ? `?${DRAFT_PARAM}=1` : "";

  function leave(path: string) {
    setRestored(false);
    startLeaving(() => router.push(path + query));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;

    const parsed = parseRepoUrl(value);
    if (!parsed) {
      setError("That doesn't look like a repo link. Try github.com/owner/name.");
      return;
    }

    if (!SUPPORTED_HOSTS.includes(parsed.host)) {
      // Live Score can't read this host, but the board may already have the
      // repo; /api/board is the static list the boards re-cut anyway.
      setError(null);
      setChecking(true);
      const data = await loadBoardData().catch(() => null);
      if (!mounted.current) return;
      setChecking(false);
      if (!data) {
        setError("Couldn't load the leaderboard. Try again.");
        return;
      }
      const onBoard = findBoardRepo(data, parsed);
      if (onBoard) {
        markSubmitted(onBoard);
        leave(repoPath(onBoard));
        return;
      }
      setError(
        `This ${hostLabel(parsed.host)} repo isn't on the leaderboard yet, and Live Score only reads GitHub for now.`,
      );
      return;
    }

    setError(null);
    track({ name: "live_score_submit", host: parsed.host, page });
    markSubmitted(parsed);
    leave(liveScorePath(parsed));
  }

  return (
    <form onSubmit={submit} className={className}>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input
          ref={input}
          id={inputId}
          type="text"
          value={value}
          // Not `disabled`, here or on the button: that drops keyboard focus, lost when an error comes back.
          readOnly={pending}
          inputMode="url"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-label={inputId ? undefined : "Repo link"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "live-score-error" : undefined}
          placeholder="github.com/owner/name"
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          className="field flex-1"
        />
        <button
          type="submit"
          disabled={!pending && value.trim() === ""}
          aria-disabled={pending}
          className="btn-primary shrink-0"
        >
          {pending ? "Scoring…" : "Score"}
          {!pending && <ArrowRight size={15} weight="bold" aria-hidden="true" />}
        </button>
      </div>

      <p role="status" className="sr-only">
        {pending ? "Scoring the repo. This can take up to a minute." : ""}
      </p>

      {error && (
        <p id="live-score-error" role="alert" className="mt-2 text-[13.5px] text-bad">
          {error}
        </p>
      )}
    </form>
  );
}
