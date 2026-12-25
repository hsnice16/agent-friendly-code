"use client";

import { ExternalLink } from "./ExternalLink";
import { IntentLink } from "./IntentLink";
import { LINK } from "./link-class";

/** `owner/name`, and its repo page when it is on the board. */
export type SkillsRepoLink = [label: string, href: string | null];

export type SkillsRow = {
  repo: SkillsRepoLink;
  agents: number;
  agentsDirUrl: string | null;
  claude: number;
  stars: string;
};

function RepoLink({ repo: [label, href], className }: { repo: SkillsRepoLink; className: string }) {
  const [owner, name] = label.split("/");
  const text = (
    <>
      {owner}/<wbr />
      {name}
    </>
  );
  return href ? (
    <IntentLink href={href} className={className}>
      {text}
    </IntentLink>
  ) : (
    <span>{text}</span>
  );
}

export function SkillsTableView({ rows }: { rows: SkillsRow[] }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region
    <section className="table-wrap" tabIndex={0} aria-label="Repos with the most agent skills">
      <table className="data-table sm:min-w-[480px] text-[14px]">
        <caption className="sr-only">
          Popular repos by number of SKILL.md files under .agents/skills and .claude/skills
        </caption>
        <thead>
          <tr>
            <th scope="col">Repo</th>
            <th scope="col" className="text-right normal-case">
              .agents/skills
            </th>
            <th scope="col" className="text-right normal-case">
              .claude/skills
            </th>
            <th scope="col" className="text-right">
              Stars
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.repo[0]}>
              <th scope="row" className="font-medium">
                <RepoLink repo={s.repo} className={`${LINK} cover-link`} />
              </th>
              <td className="text-right tabular-nums">
                {s.agentsDirUrl ? <ExternalLink href={s.agentsDirUrl}>{s.agents}</ExternalLink> : s.agents || "—"}
              </td>
              <td className="text-right tabular-nums">{s.claude || "—"}</td>
              <td className="text-right tabular-nums text-ink-dim">{s.stars}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Repos in a sentence, with an optional count after each. */
export function SkillsRepoList({ repos }: { repos: { repo: SkillsRepoLink; count?: number }[] }) {
  return repos.map(({ repo, count }, i) => (
    <span key={repo[0]}>
      {i > 0 && ", "}
      <RepoLink repo={repo} className="prose-link" />
      {count != null && <> ({count})</>}
    </span>
  ));
}
