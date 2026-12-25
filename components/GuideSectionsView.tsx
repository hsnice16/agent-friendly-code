"use client";

import type { GuideBlock, GuideSection } from "@/lib/guides/types";
import type { ModelId } from "@/lib/scoring/weights";
import { percent } from "@/lib/utils/format";
import { modelPath } from "@/lib/utils/leaderboard-href";
import type { PackedRows } from "@/lib/utils/pack-rows";
import { plainText } from "@/lib/utils/plain-text";

import { AgentsMdExampleTableView, type ExampleTableRow } from "./AgentsMdExampleTableView";
import { CodeText } from "./CodeText";
import { CopySnippet } from "./CopySnippet";
import { IntentLink } from "./IntentLink";
import { JsonLd } from "./JsonLd";
import { LinkedText } from "./LinkedText";
import { Panel, PanelHeading } from "./Panel";
import { PROSE } from "./prose-class";

type AgentBoardBlock = {
  kind: "agentBoard";
  checked: string;
  total: number;
  scoredOn: string | null;
  rows: {
    id: ModelId;
    label: string;
    benchmark: string;
    average: string;
    median: string | null;
    file: string;
    fileCount: number;
  }[];
};

/** A guide's block with its `{{stat}}` tokens filled and its board data read. */
export type GuideBlockData =
  | Exclude<GuideBlock, { kind: "examples" | "agentBoard" }>
  | { kind: "examples"; file: string; rows: PackedRows<ExampleTableRow>; showLanguage: boolean }
  | AgentBoardBlock;

export type GuideSectionData = Pick<GuideSection, "id" | "heading" | "tone"> & {
  /** Set on the section whose ordered list is the page's HowTo. */
  howToUrl?: string;
  blocks: GuideBlockData[];
};

export function GuideSectionsView({ sections }: { sections: GuideSectionData[] }) {
  return sections.map((s) => (
    <div key={s.id} id={s.id} className="scroll-mt-24">
      <HowToJsonLd section={s} />
      <Panel tone={s.tone}>
        <PanelHeading tone={s.tone}>{s.heading}</PanelHeading>
        <div className="flex flex-col gap-3">
          {s.blocks.map((b, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a guide's blocks are static and never reorder
            <Block key={i} b={b} />
          ))}
        </div>
      </Panel>
    </div>
  ));
}

// HowTo from the steps the page shows, so the markup can't list a step the reader doesn't see.
function HowToJsonLd({ section }: { section: GuideSectionData }) {
  const list = section.blocks.find((b) => b.kind === "list" && b.ordered);
  if (!section.howToUrl || list?.kind !== "list") return null;
  return (
    <JsonLd
      data={{
        "@type": "HowTo",
        name: section.heading,
        url: section.howToUrl,
        step: list.items.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text: plainText(text) })),
      }}
    />
  );
}

function Block({ b }: { b: GuideBlockData }) {
  switch (b.kind) {
    case "p":
      return (
        <p className={PROSE}>
          <LinkedText text={b.text} />
        </p>
      );
    case "list": {
      const Tag = b.ordered ? "ol" : "ul";
      return (
        <Tag
          className={`m-0 ml-5 ${b.ordered ? "list-decimal" : "list-disc"} max-w-[76ch] text-[14.5px] leading-relaxed text-ink-dim`}
        >
          {b.items.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static items
            <li key={i}>
              <LinkedText text={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "table":
      return (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region
        <section className="table-wrap" tabIndex={0} aria-label={b.caption ?? b.head.join(", ")}>
          <table className="data-table text-[13.5px]">
            {b.caption && <caption className="sr-only">{b.caption}</caption>}
            <thead>
              <tr>
                {b.head.map((h) => (
                  <th key={h} scope="col">
                    <CodeText text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, r) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static rows
                <tr key={r}>
                  {row.map((cell, c) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: columns are fixed by the head
                    <td key={c} className={c === 0 ? "font-medium text-ink" : "text-ink-dim"}>
                      <LinkedText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    case "snippet":
      return (
        <div>
          <p className="m-0 mb-1.5 text-[12.5px] font-medium text-muted">
            <code className="text-ink-dim [overflow-wrap:anywhere]">{b.caption}</code>
          </p>
          <CopySnippet text={b.text} label={b.caption} wrap={b.wrap} />
        </div>
      );
    case "examples":
      return (
        <AgentsMdExampleTableView
          rows={b.rows}
          caption={`Repos on the board with a ${b.file}`}
          showLanguage={b.showLanguage}
        />
      );
    case "agentBoard":
      return <AgentBoardTable board={b} />;
  }
}

function AgentBoardTable({ board }: { board: AgentBoardBlock }) {
  const caption = "Each agent's benchmark standing beside how the leaderboard's repos are set up for it";
  return (
    <div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region */}
      <section className="table-wrap" tabIndex={0} aria-label={caption}>
        <table className="data-table text-[13.5px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Agent</th>
              <th scope="col">Benchmarks</th>
              <th scope="col">Board average (median)</th>
              <th scope="col">Repos with its own file</th>
            </tr>
          </thead>
          <tbody className="text-ink-dim">
            {board.rows.map((r) => (
              <tr key={r.id}>
                <th scope="row" className="font-medium">
                  <IntentLink href={modelPath(r.id)} className="cover-link prose-link">
                    {r.label}
                  </IntentLink>
                </th>
                <td>{r.benchmark}</td>
                <td className="tabular-nums">
                  {r.average} ({r.median ?? "—"})
                </td>
                <td>
                  {r.file}: {r.fileCount} ({percent(r.fileCount, board.total)})
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="mt-1.5 mb-0 text-[13px] text-muted">
        Board columns: {board.total} repos{board.scoredOn && `, last rescored ${board.scoredOn}`}. Benchmarks: each
        leaderboard as of {board.checked}.
      </p>
    </div>
  );
}
