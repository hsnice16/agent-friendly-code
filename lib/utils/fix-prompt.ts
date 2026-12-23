import { MODEL_LABEL } from "../model-labels";
import { SIGNAL_TEXT } from "../signal-text";
import { checkPath } from "./check-slug";
import type { SwitchAgent } from "./suggestion-switch";

/** An agent's fix list as a prompt to paste into it. */
export function fixPrompt({
  slug,
  agent,
  appUrl,
  recheckPath,
}: {
  slug: string;
  agent: SwitchAgent;
  appUrl: string;
  /** Left out for a board repo, whose page moves only with the daily rescore. */
  recheckPath?: string;
}): string {
  const label = MODEL_LABEL[agent.id];
  const fixes = agent.fixes.map(([id, gain], i) => {
    const { label: check, suggestion, modelSuggestion } = SIGNAL_TEXT[id];
    return `${i + 1}. ${check} (+${gain.toFixed(1)} points): ${modelSuggestion?.[agent.id] ?? suggestion}\n   How: ${appUrl}${checkPath(id)}`;
  });

  return [
    `Make ${slug} easier for ${label} to work in. These are the gaps a scan found, biggest gain first:`,
    fixes.join("\n"),
    "Read the repo before you write anything. Take commands from its manifests and CI, never guess one. Skip a fix that doesn't suit this repo and say why. Keep each change small, and show me the diff before committing.",
    ...(recheckPath ? [`Once it's pushed, re-check the score: ${appUrl}${recheckPath}`] : []),
  ].join("\n\n");
}
