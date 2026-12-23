import { CopySnippet, type SnippetTone } from "./CopySnippet";
import { Panel, PanelHeading } from "./Panel";

type Props = {
  actionUses: string;
  highlight?: SnippetTone;
};

export function ActionEmbed({ actionUses, highlight = false }: Props) {
  const tone = highlight || undefined;
  const yaml = `# .github/workflows/agent-friendly.yml
name: Agent-friendly score diff

on:
  pull_request:
    branches: [main]

permissions:
  contents: read
  pull-requests: write

# Two runs at once could each post a comment.
concurrency:
  group: agent-friendly-\${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  score-diff:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: ${actionUses}
        with:
          comment: on-change`;

  return (
    <Panel tone={tone}>
      <PanelHeading tone={tone}>Check the score on every pull request</PanelHeading>

      <p className="m-0 mb-3 text-[13px] text-muted">
        Add this file. A pull request that changes a check gets one comment on how the score moved and why.
      </p>

      <CopySnippet text={yaml} highlight={highlight} event={{ name: "copy_install", tool: "action" }} />

      <p className="mt-3 text-[12.5px] text-muted">
        No secret needed. Without <code className="text-ink-dim">comment: on-change</code>, every pull request gets a
        comment.
      </p>
    </Panel>
  );
}
