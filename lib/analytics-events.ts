import type { ScoreTier } from "./utils/score";

// The site's own events, one name each, so GA reports stay countable.
export type AnalyticsEvent =
  | { name: "live_score_submit"; host: string; page: LiveScoreFormPage }
  | { name: "live_score_result"; outcome: LiveScoreOutcome; tier?: ScoreTier; repo?: string }
  | { name: "live_score_example_click"; page: LiveScoreFormPage }
  | { name: "share_score"; network: ShareNetwork }
  | { name: "badge_copy"; page: "repo" | "live_score" | "live_score_callout" }
  | {
      name: "copy_install";
      tool: "npx" | "skill" | "skill_hook" | "action" | "starter_agents_md" | "example_agents_md";
    }
  | { name: "skills_sh_click"; placement: "rail" | "footer" }
  | { name: "package_lookup"; registry: string }
  | { name: "select_agent"; agent: string }
  | { name: "copy_fixes"; agent: string }
  | { name: "fix_list_click"; page: "repo" | "live_score" }
  // GA4's recommended name: its built-in "Search term" dimension reads `search_term`.
  | { name: "search"; search_term: string; results: number; board: string }
  | { name: "leaderboard_filter"; filter: "host" | "badge" | "sort"; option: string }
  | { name: "score_nudge_click"; page: ScoreNudgePage }
  | { name: "generator_cta_click"; page: GeneratorCtaPage }
  | { name: "starter_open"; page: "repo" | "score" }
  | { name: "skill_cta_click"; page: InstallCtaPage }
  | { name: "action_cta_click"; page: InstallCtaPage }
  // Per sponsor, so each one's views and clicks can be reported back to them.
  | { name: "sponsor_impression"; sponsor: string; slot: number; placement: SponsorPlacement }
  | { name: "sponsor_click"; sponsor: string; slot: number; placement: SponsorPlacement }
  | { name: "sponsor_hover"; slot: number; placement: SponsorPlacement; kind: "open"; sponsor?: never }
  | { name: "sponsor_hover"; slot: number; placement: SponsorPlacement; kind: "sponsor"; sponsor: string }
  | { name: "advertise_click"; placement: SponsorPlacement; from: "heading" | "open_slot" }
  | { name: "advertise_form_start" }
  | { name: "advertise_checkout"; slot: number }
  // Dodo's return URL, so a hint at best: the webhook is what books the slot.
  | { name: "advertise_checkout_return"; outcome: "paid" | "pending" | "failed" }
  // `house`: our own repo, filling the spot while none is sold.
  | { name: "promoted_impression"; repo: string; house: boolean }
  // To our page about the repo: the row's score now, the whole row before January 2027.
  | { name: "promoted_click"; repo: string; house: boolean }
  // To its host. GA's automatic outbound `click` can't tell these from the repo's normal row, or from search visitors.
  | { name: "promoted_open_click"; repo: string; house: boolean }
  | { name: "promoted_host_click"; repo: string; house: boolean }
  | { name: "promote_checkout" }
  | { name: "theme_switch"; to: "light" | "dark" }
  | { name: "promote_nudge_click"; page: "repo" | "live_score" | "board"; at: "hero" | "card" | "intro" | "tag" }
  | { name: "promote_checkout_return"; outcome: "paid" | "pending" | "failed" }
  // The email link shown while checkout is switched off.
  | { name: "advertise_interest" };

// `page` is the GA "Page" dimension: a new value needs no setup there, a new param would.
export type LiveScoreFormPage = "home" | "score" | "generator" | "model" | "examples" | "language" | "framework";
export type ScoreNudgePage =
  | "repo"
  | "model"
  | "guide"
  | "check"
  | "report"
  | "topic"
  | "language"
  | "agents"
  | "methodology";
export type GeneratorCtaPage =
  | "home"
  | "repo"
  | "repo_starter"
  | "score_starter"
  | "score"
  | "check"
  | "examples"
  | "language"
  | "framework"
  | "vs";
export type InstallCtaPage = "home" | "repo" | "score" | "model";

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
