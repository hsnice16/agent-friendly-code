import type { ScoreTier } from "./utils/score";

// The site's own events, one name each, so GA reports stay countable.
export type AnalyticsEvent =
  | { name: "live_score_submit"; host: string }
  | { name: "live_score_result"; outcome: LiveScoreOutcome; tier?: ScoreTier }
  | { name: "share_score"; network: ShareNetwork }
  | { name: "badge_copy"; page: "repo" | "live_score" }
  | { name: "copy_install"; tool: "skill" | "skill_hook" | "action" | "starter_agents_md" | "example_agents_md" }
  | { name: "package_lookup"; registry: string }
  | { name: "select_agent"; agent: string }
  // GA4's recommended name: its built-in "Search term" dimension reads `search_term`.
  | { name: "search"; search_term: string; results: number; board: string }
  | { name: "leaderboard_filter"; filter: "host" | "badge" | "sort"; option: string }
  | { name: "score_nudge_click"; page: ScoreNudgePage }
  | { name: "generator_cta_click"; page: GeneratorCtaPage }
  | { name: "starter_open"; page: "repo" | "score" }
  // Per sponsor, so each one's views and clicks can be reported back to them.
  | { name: "sponsor_impression"; sponsor: string; slot: number; placement: SponsorPlacement }
  | { name: "sponsor_click"; sponsor: string; slot: number; placement: SponsorPlacement }
  | { name: "advertise_click"; placement: SponsorPlacement; from: "heading" | "open_slot" }
  | { name: "advertise_form_start" }
  | { name: "advertise_checkout"; slot: number }
  // Dodo's return URL, so a hint at best: the webhook is what books the slot.
  | { name: "advertise_checkout_return"; outcome: "paid" | "pending" | "failed" }
  // Asking to hear when booking opens: demand measured before checkout is switched on.
  | { name: "advertise_interest" };

export type ScoreNudgePage = "repo" | "model" | "guide";
export type GeneratorCtaPage = "home" | "repo" | "score" | "check" | "examples" | "language" | "framework";

export type SponsorPlacement = "rail" | "strip";

export type ShareNetwork = "x" | "linkedin" | "bluesky" | "copy_link";
export type LiveScoreOutcome = "scored" | "not_found" | "too_large" | "unsupported" | "error";

/** No-op until gtag has loaded; it queues behind consent like page views do. */
export function track({ name, ...params }: AnalyticsEvent): void {
  const gtag = (window as { gtag?: (...args: unknown[]) => void }).gtag;
  try {
    gtag?.("event", name, params);
  } catch {
    // Analytics must never break the click that triggered it.
  }
}
