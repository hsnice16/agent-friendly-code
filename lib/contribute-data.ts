import { aiPolicyByRepo, STANCE_LABEL } from "./ai-policy";
import {
  buildContributeList,
  CONTRIBUTE_SIGNAL_IDS,
  type ContributeList,
  type ContributePolicy,
  type ContributeSignals,
} from "./contribute";
import { listLeaderboardOverall, listSignalFiles } from "./db";
import { CENSUS } from "./file-census";
import { repoKey } from "./utils/repo-path";

export function getContributeList(): ContributeList {
  const signals = Object.fromEntries(CONTRIBUTE_SIGNAL_IDS.map((id) => [id, listSignalFiles(id)])) as ContributeSignals;
  const board = listLeaderboardOverall();
  const found = aiPolicyByRepo();
  // Policies were read from the census's repos only; a repo added since was never looked at.
  const scanned = new Set(CENSUS.repos.filter((c) => !c.error).map(repoKey));
  const policies = new Map<number, ContributePolicy>(
    board.flatMap((r): [number, ContributePolicy][] => {
      const p = found.get(repoKey(r));
      if (p) return [[r.id, { label: STANCE_LABEL[p.stance], url: p.url, refusesAi: p.stance === "bans" }]];
      return r.host === "github" && !scanned.has(repoKey(r)) ? [[r.id, { label: "not scanned", url: null }]] : [];
    }),
  );
  return buildContributeList(board, signals, policies);
}
