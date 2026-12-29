import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bestByLanguage } from "../lib/best-by-language";
import { LANGUAGE_HUB_MIN_REPOS, LEAD_MIN_STARS } from "../lib/constants/scoring";
import type { LeaderboardRow } from "../lib/types/db";

function group(language: string, stars: number[]): LeaderboardRow[] {
  return stars.map((s, i) => ({
    id: i,
    host: "github",
    owner: language,
    name: `r${i}`,
    url: "",
    stars: s,
    language,
    score: 90 - i,
    overall_score: null,
    default_branch: null,
    badge_embedded: 0,
    last_scored_at: null,
    content_changed_at: null,
    previous_overall_score: null,
  }));
}

const hub = (first: number, rest: number) => [first, ...Array(LANGUAGE_HUB_MIN_REPOS - 1).fill(rest)];

describe("bestByLanguage", () => {
  it("names the highest-ranked repo above the star floor", () => {
    const [best] = bestByLanguage(group("Go", hub(LEAD_MIN_STARS - 1, LEAD_MIN_STARS)));
    assert.deepEqual([best.slug, best.name, best.score], ["go", "r1", 89]);
  });

  it("skips a language with no page, or with no repo above the floor", () => {
    assert.deepEqual(bestByLanguage(group("Nim", [500])), []);
    assert.deepEqual(bestByLanguage(group("Go", hub(1, 1))), []);
  });
});
