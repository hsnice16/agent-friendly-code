"use client";

import { startTransition, useEffect, useRef, useState } from "react";

import { track } from "@/lib/analytics-events";
import { MODEL_LABEL } from "@/lib/model-labels";
import { SIGNAL_TEXT } from "@/lib/signal-text";
import { centerPill } from "@/lib/utils/center-pill";
import { fixPrompt } from "@/lib/utils/fix-prompt";
import type { SwitchAgent } from "@/lib/utils/suggestion-switch";
import { APP_URL } from "@/lib/version";

import { CopyButton } from "./CopyButton";
import { Panel, PanelHeading } from "./Panel";
import { pillClass } from "./pill-class";
import { SuggestionItem } from "./SuggestionItem";

/**
 * Buttons, not `?model=` links: a crawlable URL per agent, all canonical to
 * this page, only spends crawl budget. Reading the query in the browser keeps
 * old `?model=` links working on a static page.
 */
export function ModelSuggestionsSwitch({
  agents,
  slug,
  recheckPath,
  initial,
}: {
  agents: SwitchAgent[];
  slug: string;
  recheckPath?: string;
  /** For a page rendered per request, which can read `?model=` before the first paint. */
  initial?: string;
}) {
  const [selected, setSelected] = useState(initial && agents.some((a) => a.id === initial) ? initial : agents[0].id);

  const row = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("model");
    const at = agents.findIndex((a) => a.id === wanted);
    if (at < 0) return;
    setSelected(agents[at].id);
    centerPill(row.current, row.current?.querySelectorAll("button")[at]);
  }, [agents]);

  function pick(id: string) {
    // Non-blocking, so the click paints before the new list renders (INP).
    startTransition(() => setSelected(id));
    const url = new URL(window.location.href);
    url.searchParams.set("model", id);
    window.history.replaceState(window.history.state, "", url);
  }

  const agent = agents.find((a) => a.id === selected) ?? agents[0];

  return (
    <Panel>
      <PanelHeading>What to fix first</PanelHeading>

      <fieldset ref={row} className="mb-4 min-w-0 pill-row">
        <legend className="sr-only">Pick an AI agent</legend>
        {agents.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === agent.id}
            onClick={() => {
              pick(a.id);
              track({ name: "select_agent", agent: a.id });
            }}
            className={pillClass(a.id === agent.id)}
          >
            {MODEL_LABEL[a.id]}
          </button>
        ))}
      </fieldset>

      {/* A short status, not aria-live on the list: that read every fix aloud on each switch. */}
      <p role="status" className="sr-only">
        Showing fixes for {MODEL_LABEL[agent.id]}
      </p>
      {agent.fixes.length === 0 ? (
        <div className="text-muted">
          Nothing to fix — this repo already has everything {MODEL_LABEL[agent.id]} looks for.
        </div>
      ) : (
        <>
          <ol className="m-0 list-none divide-y divide-line p-0">
            {agent.fixes.map(([signalId, scoreGain], i) => {
              const { label, suggestion, modelSuggestion } = SIGNAL_TEXT[signalId];
              const text = modelSuggestion?.[agent.id] ?? suggestion;
              return (
                <SuggestionItem
                  key={signalId}
                  suggestion={{ label, suggestion: text, signalId, scoreGain }}
                  index={i}
                />
              );
            })}
          </ol>
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="m-0 text-[13px] text-muted">Paste the list into {MODEL_LABEL[agent.id]} and let it start.</p>
            <CopyButton
              text={fixPrompt({ slug, agent, appUrl: APP_URL, recheckPath })}
              event={{ name: "copy_fixes", agent: agent.id }}
              className="btn-secondary btn-sm shrink-0 max-sm:w-full"
            >
              Copy fixes for {MODEL_LABEL[agent.id]}
            </CopyButton>
          </div>
        </>
      )}
    </Panel>
  );
}
