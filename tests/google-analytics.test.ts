import assert from "node:assert/strict";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { APP_HOST } from "@/lib/version";

/** Runs the inline script on `url`; the page's address when gtag.js is requested. */
function addressSeenByGtag(url: string): string {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST";
  const location = { host: new URL(url).host, href: url };
  let seen = "";
  const window: Record<string, unknown> = {};
  const context = {
    URL,
    window,
    location,
    history: {
      state: null,
      replaceState(_s: unknown, _t: string, next: string) {
        location.href = next;
      },
    },
    localStorage: { getItem: () => null },
    document: {
      createElement: () => ({}),
      head: {
        appendChild() {
          seen = location.href;
        },
      },
    },
    // Bare names in the script are window properties in a browser.
    get dataLayer() {
      return window.dataLayer;
    },
    get gtag() {
      return window.gtag;
    },
  };
  runInNewContext(GoogleAnalytics()?.props.children, context);
  return seen;
}

it("drops the buyer's email from the address before Google Analytics loads, and nothing else", () => {
  const base = `https://${APP_HOST}/promote?promote=done&status=succeeded`;
  assert.equal(addressSeenByGtag(`${base}&email=buyer%40example.com`), base);
  assert.equal(addressSeenByGtag(base), base);
});
