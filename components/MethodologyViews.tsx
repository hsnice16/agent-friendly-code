"use client";

import { checkPath } from "@/lib/utils/check-slug";

import { CodeText } from "./CodeText";
import { ExternalLink } from "./ExternalLink";
import { IntentLink } from "./IntentLink";

export function ChecksView({ checks }: { checks: { id: string; label: string; description: string; fix: string }[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {checks.map((s) => (
        <li
          key={s.id}
          className="flex flex-col gap-2 py-3 link-row sm:grid sm:grid-cols-[160px_1fr] sm:items-start sm:gap-5"
        >
          <div className="text-[14.5px]">
            <IntentLink href={checkPath(s.id)} className="font-medium ink-link cover-link">
              {s.label}
            </IntentLink>
            <div className="mt-0.5 font-mono text-[11.5px] text-muted">{s.id}</div>
          </div>

          <div className="min-w-0 [overflow-wrap:anywhere]">
            <div className="text-sm text-ink-dim">
              <CodeText text={s.description} />
            </div>
            <div className="mt-1.5 text-[13px] text-muted">
              <strong className="text-ink-dim">Improve:</strong> <CodeText text={s.fix} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export type AgentWeightsRow = {
  id: string;
  label: string;
  rationale: string;
  sources: [url: string, label: string][];
  /** Heaviest first; `check` indexes `checks`, so the ids ship once. */
  weights: [check: number, weight: number][];
};

export function AgentWeightsView({ agents, checks }: { agents: AgentWeightsRow[]; checks: string[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {agents.map((m) => (
        <li key={m.id} id={`model-${m.id}`} className="scroll-mt-20 border-b border-line py-3 last:border-b-0">
          <div className="text-[15px] font-medium">{m.label}</div>
          <div className="mt-1 text-[13.5px] text-ink-dim">
            <CodeText text={m.rationale} />
          </div>

          {m.sources.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12.5px] text-muted">
              <span>Sources:</span>

              {m.sources.map(([url, label]) => (
                <ExternalLink key={url} href={url} title={url}>
                  {label}
                </ExternalLink>
              ))}
            </div>
          )}

          <details className="mt-4 text-[13px] text-muted">
            {/* The padding makes a 44px tap target; the margin gives the space back. */}
            <summary className="-my-2.5 cursor-pointer py-2.5 hover:text-ink">Weights</summary>

            <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-surface-2 px-3 py-2 font-mono text-xs leading-relaxed">
              {m.weights.map(([check, weight]) => `${checks[check].padEnd(16)} ${weight.toFixed(2)}`).join("\n")}
            </pre>
          </details>
        </li>
      ))}
    </ul>
  );
}
