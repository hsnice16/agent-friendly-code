import { BOARD_CACHE_CONTROL } from "@/lib/constants/cache";
import { APP_URL } from "@/lib/version";

// A page that redirects is rendered per request and sent `no-store`; a route
// handler's 308 can carry its own Cache-Control, so the CDN answers repeats.
// Vercel's cache is per deployment, so a rescore deploy drops stale targets.
export function cachedRedirect(path: string, request: Request): Response {
  return new Response(null, {
    status: 308,
    headers: { Location: `${path}${new URL(request.url).search}`, "Cache-Control": BOARD_CACHE_CONTROL },
  });
}

const NOT_FOUND_TIMEOUT_MS = 5_000;

const FALLBACK_HTML = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>Not found</title><body style="font:16px/1.6 system-ui;max-width:40rem;margin:4rem auto;padding:0 1rem"><h1>Not found</h1><p>We haven't scored a repo at this address. <a href="/score">Score any public repo</a> or go to the <a href="/">leaderboard</a>.</p></body></html>`;

// `notFound()` in a route handler sends an empty 404, and app/not-found.tsx is
// what a visitor typing an unscored repo needs: it leads with Live Score. That
// page is prerendered, so the fetch is a CDN hit. APP_URL, not the request's
// host: a forged Host would otherwise pick the page that gets cached here. A
// preview therefore serves production's copy, whose asset hashes may differ.
export async function notFoundPage(): Promise<Response> {
  try {
    // A stalled CDN must not hold the request open; the plain page below is the fallback.
    const page = await fetch(new URL("/_not-found", APP_URL), { signal: AbortSignal.timeout(NOT_FOUND_TIMEOUT_MS) });
    const type = page.headers.get("Content-Type") ?? "";
    // Vercel serves the route itself as a 200, `next start` as a 404.
    if ((page.ok || page.status === 404) && type.startsWith("text/html")) {
      // Read in full here: streamed, a stall would cut the page short after its headers are sent.
      return new Response(await page.text(), {
        status: 404,
        headers: { "Content-Type": type, "Cache-Control": BOARD_CACHE_CONTROL },
      });
    }
  } catch {
    // Falls through to the plain page, uncached so the next request retries.
  }

  return new Response(FALLBACK_HTML, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
