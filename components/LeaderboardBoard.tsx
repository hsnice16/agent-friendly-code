import { toBoardRow } from "@/lib/board-data";
import type { LeaderboardView } from "@/lib/leaderboard-view";
import { MODEL_BY_ID, MODELS } from "@/lib/scoring/weights";
import { housePromotion } from "@/lib/sponsors/promote-target";
import type { LeaderboardStats } from "@/lib/types/db";
import { boardPage } from "@/lib/utils/board-item-list";
import { BoardClient } from "./BoardClient";
import { CodeText } from "./CodeText";
import { PromoteLink } from "./PromotedRepos";
import { RelativeTime } from "./RelativeTime";
import { SponsorMarquee } from "./SponsorSlots";

const AGENTS = [{ id: "overall" as const, label: "Overall" }, ...MODELS.map((m) => ({ id: m.id, label: m.label }))];

const HOUSE = housePromotion();

// Only this board's numbers: the row ships in every board page's payload.
const houseFor = (model: LeaderboardView["model"]) =>
  HOUSE.map((p) => ({
    ...p,
    ranks: { [model]: p.ranks[model] },
    scores: { overall: p.scores.overall, models: model === "overall" ? {} : { [model]: p.scores.models[model] } },
  }));

const DATE = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

type Props = {
  view: LeaderboardView;
  stats: LeaderboardStats;
  /** Off where the page shows the rationale elsewhere, or not at all. */
  rationale?: boolean;
  /** Off where the page places the sponsor strip itself. */
  sponsors?: boolean;
};

export function LeaderboardBoard({ view, stats, rationale: showRationale = true, sponsors = true }: Props) {
  const { page, totalPages, model } = view;
  const { startIdx, rows } = boardPage(view);

  const activeLabel = model === "overall" ? "Overall" : MODEL_BY_ID[model].label;
  const rationale = model === "overall" ? "the average of every agent's score." : MODEL_BY_ID[model].rationale;

  return (
    <div data-board>
      <BoardClient
        key={`${model}:${page}`}
        model={model}
        agents={AGENTS}
        activeLabel={activeLabel}
        intro={
          <div className="mx-0.5 mb-5 -mt-0.5 flex flex-col gap-x-6 gap-y-1.5 sm:flex-row sm:items-baseline sm:justify-between">
            {showRationale && (
              <div className="max-w-[80ch] text-[13px] leading-[1.55] text-muted">
                <strong className="text-ink-dim">{activeLabel}</strong> — <CodeText text={rationale} />
              </div>
            )}
            <span className="sm:ml-auto">
              <PromoteLink />
            </span>
          </div>
        }
        server={{ page, totalPages, startIdx, rows: rows.map(toBoardRow) }}
        afterToolbar={sponsors && <SponsorMarquee inline className="mb-4" />}
        promoted={{ on: model, house: houseFor(model) }}
        summary={
          <p className="m-0 text-[12.5px] text-muted">
            Tracking <strong className="font-medium text-ink-dim">{stats.count}</strong>{" "}
            {stats.count === 1 ? "repo" : "repos"}
            {stats.lastScoredAt != null && (
              <>
                {" · "}last updated{" "}
                <RelativeTime
                  epochSec={stats.lastScoredAt}
                  fallback={DATE.format(new Date(stats.lastScoredAt * 1000))}
                />
              </>
            )}
          </p>
        }
      />
    </div>
  );
}
