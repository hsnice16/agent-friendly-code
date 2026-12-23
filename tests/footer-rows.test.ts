import assert from "node:assert/strict";
import { test } from "node:test";

import { footerDirectoryRows } from "../lib/footer-directory";
import { FOOTER_ROWS } from "../lib/footer-rows";

test("the footer's written-out rows match the registries", () => {
  assert.deepEqual(FOOTER_ROWS, footerDirectoryRows());
});
