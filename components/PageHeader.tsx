import type { ReactNode } from "react";

import { formatDate } from "@/lib/utils/format";

import type { Crumb } from "./BreadcrumbJsonLd";
import { PageHeaderView } from "./PageHeaderView";

// Re-exported here, not from the view: a "use client" file gives the server a reference, not the string.
export { PAGE_LEAD } from "./prose-class";

type Props = {
  title: ReactNode;
  lead?: ReactNode;
  crumbs?: { current: Crumb; parents?: Crumb[] };
  /**
   * An ISO date or YYYY-MM-DD: shows the byline. Pass the page's JSON-LD
   * dateModified, which Google expects the visible date to match.
   */
  updated?: string | null;
  children?: ReactNode;
};

/** Every page's title block, so the h1 size and the gap to the first card are the same site-wide. */
export function PageHeader({ updated, ...rest }: Props) {
  // Formatted here: ICU output differs between Node and browsers (lib/utils/format.ts).
  const byline = updated ? { byline: { iso: updated, day: formatDate(Date.parse(updated) / 1000) } } : {};
  return <PageHeaderView {...rest} {...byline} />;
}
