export type SignalResult = {
  id: string;
  label: string;
  detail: string;
  pass: number; // 0..1
  matchedPath?: string;
  /** Per agent id, where an agent reads different files than `pass` was judged on. */
  byModel?: Record<string, number>;
};

export type Signal = {
  id: string;
  label: string;
  description: string;
  improveSuggestion: string;
  /** Per agent id, where the shared fix would point that agent at a file it doesn't read. */
  modelSuggestion?: Record<string, string>;
  check: (repoPath: string) => SignalResult;
};
