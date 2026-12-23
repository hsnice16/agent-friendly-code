"use client";

import { ExternalLink } from "./ExternalLink";

/** A "From the docs" line's links. `labels` are resolved on the server: `distinctSourceLabels` sits beside MODELS. */
export function SourceLinks({ urls, labels }: { urls: string[]; labels: string[] }) {
  return labels.map((label, i) => (
    <span key={urls[i]}>
      {i > 0 && " · "}
      <ExternalLink href={urls[i]} title={urls[i]}>
        {label}
      </ExternalLink>
    </span>
  ));
}
