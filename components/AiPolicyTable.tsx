import { type AiPolicy, groupByStance, STANCE_LABEL, STANCE_MEANING, type Stance, stanceAnchor } from "@/lib/ai-policy";
import { packRows } from "@/lib/utils/pack-rows";
import { shortenRepoUrl } from "@/lib/utils/repo-file-url";
import { repoKey } from "@/lib/utils/repo-path";

import { AiPolicyTableView } from "./AiPolicyTableView";
import { stanceChipClass } from "./stance-chip";

export function StanceChip({ stance }: { stance: Stance }) {
  return <span className={stanceChipClass(stance)}>{STANCE_LABEL[stance]}</span>;
}

/** Grouped rather than filtered, so every stance has an anchor the breakdown links to. */
export function AiPolicyTable({ policies, onBoard }: { policies: AiPolicy[]; onBoard: Set<string> }) {
  const groups = groupByStance(policies).map((g) => ({
    stance: g.stance,
    label: STANCE_LABEL[g.stance],
    meaning: STANCE_MEANING[g.stance],
    anchor: stanceAnchor(g.stance),
    rows: packRows(
      g.policies.map((p) => ({
        owner: p.owner,
        name: p.name,
        onBoard: onBoard.has(repoKey(p)),
        summary: p.summary,
        url: shortenRepoUrl(p, p.url),
        path: p.path,
        host: p.host,
      })),
    ),
  }));

  return <AiPolicyTableView groups={groups} />;
}
