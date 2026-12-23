import type { ImprovementSuggestion } from "@/lib/scoring/scorer";
import { checkPath } from "@/lib/utils/check-slug";

import { CodeText } from "./CodeText";
import { IntentLink } from "./IntentLink";

type Suggestion = Pick<ImprovementSuggestion, "label" | "signalId" | "suggestion" | "scoreGain">;

/** Goes in a `divide-y divide-line` list. */
export function SuggestionItem({ index, suggestion }: { index: number; suggestion: Suggestion }) {
  return (
    // Visitors clicked fixes expecting the how-to; the check page has it.
    <li className="fix-row link-target">
      <div className="glyph mt-0.5 size-[22px] bg-accent text-[11.5px] font-bold text-bg">{index + 1}</div>

      {/* Fix text like `.cursor/rules/*.mdc` has no break point; without these the
          row outgrows a phone screen and pushes the points off the edge. */}
      <div className="min-w-0 break-words">
        <IntentLink href={checkPath(suggestion.signalId)} className="cover-link text-[15px] font-medium ink-link">
          {suggestion.label}
        </IntentLink>
        <div className="mt-1 text-[13.5px] leading-relaxed text-ink-dim">
          <CodeText text={suggestion.suggestion} />
        </div>
      </div>

      {/* Under the text on phones: a column of its own leaves the fix a word per line. */}
      <div className="fix-impact">+{suggestion.scoreGain.toFixed(1)} pts</div>
    </li>
  );
}
