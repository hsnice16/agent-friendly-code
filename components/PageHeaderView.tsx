"use client";

import type { ReactNode } from "react";

import { AUTHOR_NAME } from "@/lib/author";

import type { Crumb } from "./BreadcrumbJsonLd";
import { Breadcrumbs } from "./Breadcrumbs";
import { IntentLink } from "./IntentLink";
import { PAGE_LEAD } from "./prose-class";

type Byline = { iso: string; day: string };

type Props = {
  title: ReactNode;
  lead?: ReactNode;
  crumbs?: { current: Crumb; parents?: Crumb[] };
  byline?: Byline;
  children?: ReactNode;
};

export function PageHeaderView({ title, lead, crumbs, byline, children }: Props) {
  return (
    <header className="mb-7">
      {crumbs && <Breadcrumbs current={crumbs.current} parents={crumbs.parents ?? []} />}
      <h1 className="m-0 text-[26px] font-bold leading-[1.2] tracking-tight sm:text-[30px] sm:leading-[1.18]">
        {title}
      </h1>
      {lead != null && <p className={`mt-2.5 ${PAGE_LEAD}`}>{lead}</p>}
      {children}
      {byline && <PageByline {...byline} />}
    </header>
  );
}

function PageByline({ iso, day }: Byline) {
  return (
    <p className="mt-3 mb-0 text-[13px] text-muted">
      By{" "}
      <IntentLink href="/about" className="dim-link">
        {AUTHOR_NAME}
      </IntentLink>{" "}
      · Updated <time dateTime={iso}>{day}</time> ·{" "}
      <IntentLink href="/methodology" className="whitespace-nowrap dim-link">
        How we score →
      </IntentLink>
    </p>
  );
}
