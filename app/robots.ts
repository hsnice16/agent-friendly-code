import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/version";

// Fetch a page when someone asks an assistant, or index for its answers: the
// visits that can cite us. The two *-Extended tokens are training opt-outs read
// by crawlers we already admit, so allowing them costs no requests.
const AI_ANSWER_BOTS = [
  "YouBot",
  "DuckAssistBot",
  "OAI-SearchBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "Google-Extended",
  "Applebot-Extended",
];

// Model training and third-party AI indexes. The guides stay open so models
// learn them; the repo and topic pages cost more origin transfer than they
// return.
const BULK_LIMITED = [
  "CCBot",
  "GPTBot",
  "Diffbot",
  "ShapBot",
  "Amazonbot",
  "ClaudeBot",
  "LinkupBot",
  "Bytespider",
  "ExaSearchBot",
  "Meta-ExternalAgent",
  "cohere-training-data-crawler",
];

// Crawlers that send few or no visitors, kept to the hubs like the bulk
// crawlers: nearly every /repo/ fetch misses the CDN and is billed as an ISR
// read. GoogleOther does R&D crawls and doesn't feed Search; meta-webindexer
// feeds Meta AI answers, which can still cite the guides and hubs.
const LOW_RETURN = ["GoogleOther", "meta-webindexer", "YandexBot", "Baiduspider"];

// /score/* is unbounded — one URL per repo that exists anywhere — and its card
// at /og/score/* can start a live score. Re-cut board URLs aren't disallowed: a
// blocked URL's canonical is never read.
//
// `_rsc` is the payload Next.js fetches when it prefetches a link. Googlebot
// follows those too: they were 94% of its requests here, against 5% for HTML.
const DISALLOW = ["/api/", "/score/", "/og/score/", "/*?_rsc=", "/*&_rsc="];

// A shared Live Score link is only worth sharing with its card, and these
// unfurlers obey robots.txt: a Disallow leaves the post with a bare URL. They
// fetch only what someone pasted, so /score/ costs nothing to open to them.
// An assistant's user fetcher is the same case: a pasted Live Score link it may not open goes uncited.
const LINK_PREVIEW = [
  "Claude-User",
  "ChatGPT-User",
  "Perplexity-User",
  "Twitterbot",
  "LinkedInBot",
  "facebookexternalhit",
  "Discordbot",
  "TelegramBot",
  "WhatsApp",
];
const PREVIEW_DISALLOW = DISALLOW.filter((path) => path !== "/score/" && path !== "/og/score/");

// The home Dataset's `distribution.contentUrl`; the longer rule beats `/api/`.
const ALLOW = ["/", "/api/repos"];

// Crawl heavily for no visitors: Petal Search (Huawei) and an SEO tool's index.
const BLOCKED = ["PetalBot", "SemrushBot"];

// A crawler that isn't rendering a link preview has no use for the cards.
const BULK_DISALLOW = [...DISALLOW, "/repo/", "/topic/", "/og/"];

export default function robots(): MetadataRoute.Robots {
  return {
    sitemap: `${APP_URL}/sitemap.xml`,
    rules: [
      { userAgent: "*", allow: ALLOW, disallow: DISALLOW },
      { userAgent: AI_ANSWER_BOTS, allow: ALLOW, disallow: DISALLOW },
      { userAgent: LINK_PREVIEW, allow: ALLOW, disallow: PREVIEW_DISALLOW },
      { userAgent: [...BULK_LIMITED, ...LOW_RETURN], allow: ALLOW, disallow: BULK_DISALLOW },
      { userAgent: BLOCKED, disallow: "/" },
    ],
  };
}
