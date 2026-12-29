import { CHECK_CONTENT } from "./check-content";
import { GUIDES } from "./guides";
import { guideModified } from "./guides/modified";
import { fillStats } from "./guides/stats";
import type { GuideBlock } from "./guides/types";
import { SIGNALS } from "./scoring/signals";
import { checkPath } from "./utils/check-path";
import { guidePath } from "./utils/guide-path";
import { APP_URL } from "./version";

// Site-relative links would resolve against wherever the file was fetched from.
const absolute = (text: string) => text.replace(/\]\((\/[^)]*)\)/g, `](${APP_URL}$1)`);

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

// The live-data blocks render from the database; their pages hold them.
function block(b: GuideBlock, url: string): string {
  switch (b.kind) {
    case "p":
      return b.text;
    case "list":
      return b.items.map((item, i) => `${b.ordered ? `${i + 1}.` : "-"} ${item}`).join("\n");
    case "table":
      return [
        `| ${b.head.map(cell).join(" | ")} |`,
        `| ${b.head.map(() => "---").join(" | ")} |`,
        ...b.rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
      ].join("\n");
    case "snippet":
      return `${b.caption}\n\n~~~\n${b.text}\n~~~`;
    case "examples":
    case "agentBoard":
      return `_Live data: see [the page](${url})._`;
  }
}

export function guidesMarkdown(stats: Record<string, string>): string {
  return GUIDES.map((g) => {
    const url = `${APP_URL}${guidePath(g.slug)}`;
    const sections = g.sections.map((s) => `### ${s.heading}\n\n${s.blocks.map((b) => block(b, url)).join("\n\n")}`);
    const faq = (g.faq ?? []).map((f) => `**${f.q}**\n\n${f.a}`);
    return [
      `## ${g.title}`,
      `Source: ${url} · updated ${guideModified(g)}`,
      g.lead,
      ...sections,
      ...(faq.length > 0 ? ["### FAQ", ...faq] : []),
      `Sources: ${g.sources.join(", ")}`,
    ].join("\n\n");
  })
    .map((text) => absolute(fillStats(text, stats)))
    .join("\n\n");
}

export function checksMarkdown(): string {
  return SIGNALS.flatMap((s) => {
    const c = CHECK_CONTENT[s.id];
    if (!c) return [];
    const url = `${APP_URL}${checkPath(s.id)}`;
    return [
      absolute(
        [
          `## ${c.title}`,
          `Source: ${url} · updated ${c.updated}`,
          c.what,
          `**Why it matters.** ${c.why}`,
          `**How it is scored.**\n\n${c.scoring.map((line) => `- ${line}`).join("\n")}`,
          `**How to fix it.** ${c.fix}`,
        ].join("\n\n"),
      ),
    ];
  }).join("\n\n");
}
