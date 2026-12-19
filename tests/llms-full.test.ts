import { strict as assert } from "node:assert";
import { describe, test } from "node:test";

import { getGuideStats } from "../lib/guides/stats";
import { checksMarkdown, guidesMarkdown } from "../lib/llms-full";
import { SIGNALS } from "../lib/scoring/signals";

describe("llms-full.txt", () => {
  const text = `${guidesMarkdown(getGuideStats())}\n${checksMarkdown()}`;

  test("every link is absolute: the file is read away from the site", () => {
    assert.doesNotMatch(text, /\]\(\//);
  });

  test("covers every check", () => {
    assert.equal(checksMarkdown().match(/^## /gm)?.length, SIGNALS.length);
  });
});
