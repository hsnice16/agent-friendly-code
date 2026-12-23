import type { ExampleRow } from "@/lib/agents-md-examples";
import { getAgentBoard } from "@/lib/guides/agent-board";
import type { GuideBlock, GuideSection } from "@/lib/guides/types";

import { exampleTableRows } from "./AgentsMdExampleTable";
import { type GuideBlockData, GuideSectionsView } from "./GuideSectionsView";

type Props = {
  sections: GuideSection[];
  /** The guide's absolute URL. */
  url: string;
  /** Fills a string's `{{stat}}` tokens; every string goes through it before render. */
  fill: (text: string) => string;
  examples: ExampleRow[];
};

/** Resolves each block to the text and rows shown; the view draws them (AGENTS.md → Conventions). */
export function GuideSections({ sections, url, fill, examples }: Props) {
  return (
    <GuideSectionsView
      sections={sections.map(({ id, heading, tone, howTo, blocks }) => ({
        id,
        heading,
        tone,
        ...(howTo ? { howToUrl: `${url}#${id}` } : {}),
        blocks: blocks.map((b) => blockData(b, fill, examples)),
      }))}
    />
  );
}

function blockData(b: GuideBlock, fill: Props["fill"], examples: ExampleRow[]): GuideBlockData {
  switch (b.kind) {
    case "p":
      return { ...b, text: fill(b.text) };
    case "list":
      return { ...b, items: b.items.map(fill) };
    case "table":
      return {
        ...b,
        rows: b.rows.map((row) => row.map(fill)),
        ...(b.caption ? { caption: fill(b.caption) } : {}),
      };
    case "snippet":
      return b;
    case "examples":
      return {
        kind: b.kind,
        file: b.file,
        rows: exampleTableRows(examplesFor(examples, b), b.language == null),
        showLanguage: b.language == null,
      };
    case "agentBoard": {
      const { rows, total, scoredOn } = getAgentBoard();
      return {
        kind: b.kind,
        checked: b.checked,
        total,
        scoredOn,
        rows: rows.map((r) => ({
          ...r,
          benchmark: b.benchmarks[r.id],
          average: r.average.toFixed(1),
          median: r.median?.toFixed(1) ?? null,
        })),
      };
    }
  }
}

const baseName = (file: string) => file.split("/").pop()?.toLowerCase();

function examplesFor(rows: ExampleRow[], b: Extract<GuideBlock, { kind: "examples" }>): ExampleRow[] {
  return rows
    .filter((r) => baseName(r.file) === b.file.toLowerCase() && (b.language == null || r.language === b.language))
    .slice(0, b.limit);
}
