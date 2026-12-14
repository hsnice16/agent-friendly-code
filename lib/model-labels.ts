// Each agent's label, for client views: MODELS carries every agent's weights and
// sources, and labels passed as props repeated in each repo page's RSC payload.
// tests/model-labels.test.ts keeps it equal to MODELS.
export const MODEL_LABEL: Record<string, string> = {
  "claude-code": "Claude Code",
  cursor: "Grok Build",
  devin: "Devin",
  "gpt-5-codex": "Codex",
  "kimi-cli": "Kimi Code CLI",
  "gemini-cli": "Gemini CLI",
  aider: "Aider",
  openhands: "OpenHands",
  pi: "Pi",
};

// Searches still use an agent's old name, so the pages that introduce it say both.
export const FORMER_LABEL: Record<string, string> = { cursor: "Cursor" };

/** "Grok Build (formerly Cursor)" where an agent is introduced; its label elsewhere. */
export function introLabel(id: string): string {
  const former = FORMER_LABEL[id];
  return former ? `${MODEL_LABEL[id]} (formerly ${former})` : MODEL_LABEL[id];
}
