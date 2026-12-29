import { toBoardRow } from "@/lib/board-data";
import type { LeaderboardView } from "@/lib/leaderboard-view";
import { MODEL_BY_ID, MODELS } from "@/lib/scoring/weights";
import { housePromotion } from "@/lib/sponsors/promote-target";
import type { LeaderboardStats } from "@/lib/types/db";
import { boardPage } from "@/lib/utils/board-item-list";
import { BoardClient } from "./BoardClient";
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
  /** Heads the board on every page but the home page, which explains the Overall score there. */
  title?: string;
  /** Off where the page places the sponsor strip itself. */
  sponsors?: boolean;
};

export function LeaderboardBoard({ view, stats, title, sponsors = true }: Props) {
  const { page, totalPages, model } = view;
  const { startIdx, rows } = boardPage(view);

  const activeLabel = model === "overall" ? "Overall" : MODEL_BY_ID[model].label;

  return (
    <div data-board>
      {title && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="m-0 text-[18px] font-semibold tracking-tight">{title}</h2>
          <PromoteLink />
        </div>
      )}
      <BoardClient
        key={`${model}:${page}`}
        model={model}
        agents={AGENTS}
        activeLabel={activeLabel}
        intro={
          !title && (
            <div className="mx-0.5 mb-5 -mt-0.5 flex flex-col gap-x-6 gap-y-1.5 sm:flex-row sm:items-baseline sm:justify-between">
              <div className="max-w-[80ch] text-[13px] leading-[1.55] text-muted">
                <strong className="text-ink-dim">Overall</strong> — the average of every agent&apos;s score.
              </div>
              <PromoteLink />
            </div>
          )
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
