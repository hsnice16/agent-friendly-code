import type { ExampleRow } from "@/lib/agents-md-examples";
import { HUB_FILES_LIMIT } from "@/lib/constants/scoring";
import { checkSubPath } from "@/lib/utils/check-path";

import { AgentsMdExampleTable } from "./AgentsMdExampleTable";
import { IntentLink } from "./IntentLink";
import { Panel, PanelHeading } from "./Panel";

/** The most-starred instructions files among a hub's repos. `rows` come most-starred first. */
export function HubFilesPanel({
  label,
  rows,
  showLanguage = true,
}: {
  label: string;
  rows: ExampleRow[];
  showLanguage?: boolean;
}) {
  if (rows.length === 0) return null;
  const shown = rows.slice(0, HUB_FILES_LIMIT);

  return (
    <div className="mt-3.5">
      <Panel>
        <PanelHeading>AGENTS.md examples from {label} repos</PanelHeading>
        <p className="mt-0 mb-3 text-[14.5px] text-ink-dim">
          {rows.length > shown.length
            ? `The ${shown.length} most-starred of ${rows.length} with an AGENTS.md or CLAUDE.md, linked at their source.`
            : "Every one here with an AGENTS.md or CLAUDE.md, linked at its source."}{" "}
          <IntentLink href={checkSubPath("agents_md", "examples")} className="arrow-link">
            Examples from every repo →
          </IntentLink>
        </p>
        <AgentsMdExampleTable
          rows={shown}
          showLanguage={showLanguage}
          caption={`AGENTS.md and CLAUDE.md files from ${label} repos, most-starred first`}
        />
      </Panel>
    </div>
  );
}
