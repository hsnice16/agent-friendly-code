import { cache } from "react";

import { fileShares } from "./agent-files";
import { type AgentStanding, agentStandings } from "./agent-scores";
import { getFilePresence, getScoredRepos } from "./agent-scores-data";
import type { ExampleRow } from "./agents-md-examples";
import { LANGUAGE_AGENTS_MIN_REPOS } from "./constants/scoring";
import { listLeaderboardOverall } from "./db";
import { commonGaps } from "./language-hubs";
import { examplesAmong } from "./leaderboard-files";
import { boardLeader } from "./leaderboard-meta";
import { relatedTopics, type TopicGroup, topicGroups } from "./topics";
import type { LeaderboardRow, SignalPassRate } from "./types/db";
import { averageScore } from "./utils/language";

export type TopicPage = TopicGroup<LeaderboardRow> & {
  average: number;
  boardAverage: number;
  withAgentFile: number;
  /** Undefined when no repo here clears the star floor. */
  top: LeaderboardRow | undefined;
  related: TopicGroup<LeaderboardRow>[];
  gaps: SignalPassRate[];
  /** Repos here with a non-empty instructions file, most-starred first. */
  files: ExampleRow[];
  /** Null below LANGUAGE_AGENTS_MIN_REPOS. */
  agents: { standings: AgentStanding[]; shares: ReturnType<typeof fileShares> } | null;
};

export const getTopicGroups = cache(() => topicGroups(listLeaderboardOverall()));

export const getTopicPage = cache((slug: string): TopicPage | null => {
  const groups = getTopicGroups();
  const group = groups.find((g) => g.slug === slug);
  if (!group) return null;

  const ids = new Set(group.rows.map((r) => r.id));
  const files = examplesAmong(group.rows);
  const agents =
    ids.size < LANGUAGE_AGENTS_MIN_REPOS
      ? null
      : {
          standings: agentStandings(getScoredRepos().filter((r) => ids.has(r.id))),
          shares: fileShares([...ids], getFilePresence()),
        };
  return {
    ...group,
    average: averageScore(group.rows),
    boardAverage: averageScore(listLeaderboardOverall()),
    withAgentFile: files.length,
    files,
    agents,
    top: boardLeader(group.rows),
    related: relatedTopics(group, groups),
    gaps: commonGaps([...ids]),
  };
});
