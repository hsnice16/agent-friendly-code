import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { THEME_COLOR } from "../lib/theme";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function tokens(selector: string): string[] {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} block missing`);
  const body = css.slice(start, css.indexOf("}", start));
  return [...body.matchAll(/(--color-[\w-]+):\s*([^;]+);/g)].map((m) => `${m[1]}=${m[2]}`);
}

describe("dark theme tokens", () => {
  it("are the same for the system setting and the theme switch", () => {
    const system = tokens(':root:not([data-theme="light"])');
    assert.ok(system.length > 10);
    assert.deepEqual(tokens(':root[data-theme="dark"]'), system);
  });

  it("colour the browser bar like the page", () => {
    assert.ok(tokens(':root[data-theme="dark"]').includes(`--color-bg=${THEME_COLOR.dark}`));
    assert.match(css, new RegExp(`--color-bg:\\s*${THEME_COLOR.light};`));
  });
});
