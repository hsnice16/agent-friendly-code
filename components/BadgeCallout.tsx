"use client";

// Client: see AGENTS.md → Conventions.
import { badgeMarkdown } from "@/lib/utils/badge";
import { REPO_URL } from "@/lib/version";

import { BadgePreview } from "./BadgePreview";
import { CopyButton } from "./CopyButton";
import { ExternalLink } from "./ExternalLink";

type Props = {
  appUrl: string;
  host: string;
  owner: string;
  name: string;
  repoPagePath: string;
  score: number;
};

// Badges have come from owners checking their own repo here, so the offer sits by the
// score they came for, not only at the foot of the page.
export function BadgeCallout({ appUrl, host, owner, name, repoPagePath, score }: Props) {
  const slug = `${host}/${owner}/${name}`;

  return (
    <aside className="callout flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[15px] font-semibold text-ink">Your repo? Show the score in its README.</p>
        <p className="m-0 mt-0.5 text-[13.5px] text-ink-dim">
          The badge follows the repo as it changes and links back here.{" "}
          <ExternalLink href={REPO_URL}>Star the project on GitHub</ExternalLink> if this helped.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
        <BadgePreview slug={slug} score={score} />
        <CopyButton
          text={badgeMarkdown(appUrl, slug, repoPagePath)}
          event={{ name: "badge_copy", page: "live_score_callout" }}
          className="btn-primary btn-sm"
        >
          Copy badge Markdown
        </CopyButton>
      </div>
    </aside>
  );
}
