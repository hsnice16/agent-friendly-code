import { isAbsolute, relative, resolve } from "node:path";

import { DEFAULT_SUGGESTION_LIMIT } from "../constants/scoring";
import { runAllSignals, SIGNAL_BY_ID, type SignalResult } from "./signals";
import { MODELS, type ModelId, type ModelProfile } from "./weights";

export type ModelScore = {
  score: number;
  modelId: ModelId;
  modelLabel: string;
  contributions: Array<{
    pass: number;
    weight: number;
    signalId: string;
    contribution: number;
  }>;
};

export type RepoScore = {
  overall: number;
  signals: SignalResult[];
  modelScores: ModelScore[];
};

/** How far a check passes for one agent: its own files where they differ from the shared ones. */
export function passFor(s: Pick<SignalResult, "pass" | "byModel">, modelId: string): number {
  return s.byModel?.[modelId] ?? s.pass;
}

function scoreOneModel(profile: ModelProfile, signals: SignalResult[]): ModelScore {
  let earned = 0;
  const contributions: ModelScore["contributions"] = [];
  const weightSum = Object.values(profile.weights).reduce((a, b) => a + b, 0);

  for (const s of signals) {
    const w = profile.weights[s.id] ?? 0;
    const pass = passFor(s, profile.id);
    const contribution = pass * w;
    earned += contribution;

    contributions.push({
      weight: w,
      contribution,
      pass,
      signalId: s.id,
    });
  }

  const score = weightSum === 0 ? 0 : (earned / weightSum) * 100;
  return {
    contributions,
    modelId: profile.id,
    modelLabel: profile.label,
    score: Math.round(score * 10) / 10,
  };
}

// Some signals return absolute paths. Relativised once here so no stored or
// rendered path carries the scanner's filesystem layout.
function toRelative(repoPath: string, p: string | undefined): string | undefined {
  if (!p || !isAbsolute(p)) {
    return p;
  }

  const rel = relative(repoPath, p);
  return rel.startsWith("..") ? p : rel || ".";
}

export function scoreRepo(repoPath: string, models: ModelProfile[] = MODELS): RepoScore {
  const root = resolve(repoPath);
  const rawSignals = runAllSignals(root);
  const signals = rawSignals.map((s) => ({
    ...s,
    matchedPath: toRelative(root, s.matchedPath),
  }));

  const modelScores = models.map((m) => scoreOneModel(m, signals));

  const overall =
    modelScores.length === 0
      ? 0
      : Math.round((modelScores.reduce((a, b) => a + b.score, 0) / modelScores.length) * 10) / 10;

  return { signals, modelScores, overall };
}

export type ImprovementSuggestion = {
  label: string;
  signalId: string;
  scoreGain: number;
  suggestion: string;
};

export function topImprovements(
  modelId: ModelId,
  signals: SignalResult[],
  limit = DEFAULT_SUGGESTION_LIMIT,
  models: ModelProfile[] = MODELS,
): ImprovementSuggestion[] {
  const profile = models.find((m) => m.id === modelId);
  if (!profile) {
    return [];
  }

  const weightSum = Object.values(profile.weights).reduce((a, b) => a + b, 0) || 1;

  return signals
    .map((s) => {
      const w = profile.weights[s.id] ?? 0;
      const scoreGain = (((1 - passFor(s, modelId)) * w) / weightSum) * 100;

      return { signalResult: s, scoreGain };
    })
    .filter((x) => x.scoreGain > 0)
    .sort((a, b) => b.scoreGain - a.scoreGain)
    .slice(0, limit)
    .map(({ signalResult, scoreGain }) => ({
      label: signalResult.label,
      signalId: signalResult.id,
      scoreGain: Math.round(scoreGain * 10) / 10,
      suggestion:
        SIGNAL_BY_ID[signalResult.id]?.modelSuggestion?.[modelId] ??
        SIGNAL_BY_ID[signalResult.id]?.improveSuggestion ??
        "",
    }));
}
