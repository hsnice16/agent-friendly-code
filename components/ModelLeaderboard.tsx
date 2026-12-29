import type { ExampleLink } from "@/lib/agents-md-example-links";
import { bestByLanguage } from "@/lib/best-by-language";
import { boardLeader, HOSTS_TEXT, modelBoardTitle, pageRanks } from "@/lib/leaderboard-meta";
import type { ModelPanel } from "@/lib/leaderboard-model-panel";
import type { LeaderboardView } from "@/lib/leaderboard-view";
import { introLabel } from "@/lib/model-labels";
import { MODEL_BY_ID, type ModelId } from "@/lib/scoring/weights";
import type { LeaderboardStats } from "@/lib/types/db";
import { boardItemList } from "@/lib/utils/board-item-list";
import { modelPath } from "@/lib/utils/leaderboard-href";

import { BestByLanguageView } from "./BestByLanguageView";
import { BoardIntentBridge } from "./BoardIntentBridge";
import { BoardKeyStat } from "./BoardKeyStat";
import { CodeText } from "./CodeText";
import { IntentLink } from "./IntentLink";
import { JsonLd } from "./JsonLd";
import { LeaderboardBoard } from "./LeaderboardBoard";
import { LeaderClause } from "./LeaderClause";
import { LiveScoreNudge } from "./LiveScoreNudge";
import { ModelReadsPanel } from "./ModelReadsPanel";
import { PageHeader } from "./PageHeader";
import { ScoreRepoCallout } from "./ScoreRepoCallout";

type Props = {
  model: ModelId;
  view: LeaderboardView;
  stats: LeaderboardStats;
  /** Page 1 only. */
  panel?: ModelPanel;
  examples?: ExampleLink[];
};

export function ModelLeaderboard({ model, view, stats, panel, examples }: Props) {
  const profile = MODEL_BY_ID[model];
  const { label } = profile;
  const itemList = boardItemList(view, modelBoardTitle(model));
  const crumbs = { current: { name: label, path: modelPath(model) } };

  if (view.page > 1) {
    const { first, last } = pageRanks(view);
    return (
      <>
        {itemList && <JsonLd data={itemList} />}
        <PageHeader
          crumbs={crumbs}
          title={`${label} leaderboard: ranks ${first}–${last}`}
          lead={
            <>
              Page {view.page} of {view.totalPages}, ranked by {label} score.{" "}
              <IntentLink href={modelPath(model)} className="prose-link">
                Top repos and what {label} reads
              </IntentLink>
            </>
          }
        />
        <LeaderboardBoard view={view} stats={stats} title={`More repos for ${label}`} />
      </>
    );
  }

  const top = boardLeader(view.allRows);

  return (
    <>
      {itemList && <JsonLd data={itemList} />}

      <PageHeader
        crumbs={crumbs}
        title={`Which public repos are easiest for ${label} to work in?`}
        lead={
          <>
            Repos from {HOSTS_TEXT}, ranked by their {introLabel(model)} score.
            {top && <LeaderClause top={top} />}
          </>
        }
      >
        <BoardKeyStat claudeMd={model === "claude-code"} />
        <BoardIntentBridge model={model} />
        {/* Half of visitors never scroll to the card below the board. */}
        <ScoreRepoCallout
          page="model"
          label={`How does your repo score for ${label}? Paste a GitHub URL.`}
          className="mt-3 max-w-[640px]"
        />
      </PageHeader>

      <LeaderboardBoard view={view} stats={stats} title={`Top repos for ${label}`} />
      <LiveScoreNudge page="model" title={`How does your repo score for ${label}?`} className="mt-5" />

      <BestByLanguageView rows={bestByLanguage(view.allRows)} agent={label} />

      <div className="mt-8 mb-4 max-w-[80ch] text-[14px] leading-[1.55] text-muted">
        {panel?.why && <p className="m-0 mb-2 text-ink-dim">{panel.why}</p>}
        <p className="m-0">
          <strong className="text-ink-dim">{label}</strong> — <CodeText text={profile.rationale} />
        </p>
      </div>

      {panel && <ModelReadsPanel model={profile} panel={panel} examples={examples} />}
    </>
  );
}
