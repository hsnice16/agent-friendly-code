import type { Metadata } from "next";
import Link from "next/link";

import { ChangelogView } from "@/components/ChangelogView";
import { PageHeader } from "@/components/PageHeader";
import { CHANGELOG } from "@/lib/changelog";
import { staticPageMetadata } from "@/lib/page-meta";

export const metadata: Metadata = staticPageMetadata("/changelog");

export default function ChangelogPage() {
  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Changelog", path: "/changelog" } }}
        title="Changelog"
        lead={
          <>
            What each release shipped from the{" "}
            <Link href="/roadmap" className="prose-link">
              roadmap
            </Link>
            .
          </>
        }
      />

      <ChangelogView
        entries={CHANGELOG.map(({ label, title, date, highlights }) => ({ label, title, date, highlights }))}
      />
    </>
  );
}
