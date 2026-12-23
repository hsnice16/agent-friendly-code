"use client";

import { useEffect, useState } from "react";

import { type RecentScore, recordScore } from "@/lib/live-score/recents";

/** Records this score in the visitor's browser and shows how it moved since they last checked. */
export function OwnScoreChange({
  host,
  owner,
  name,
  score,
  board,
  hidden,
}: Omit<RecentScore, "previous"> & {
  /** Record only: the page already shows a change. */
  hidden?: boolean;
}) {
  const [previous, setPrevious] = useState<number | null>(null);

  useEffect(() => {
    setPrevious(recordScore({ host, owner, name, score, board }));
  }, [host, owner, name, score, board]);

  if (hidden || previous === null) return null;
  const diff = score - previous;

  return (
    <p className="m-0 mt-1.5 text-[12.5px] leading-snug tabular-nums text-muted">
      <span className={`font-medium ${diff < 0 ? "text-bad" : "text-ok"}`}>
        {diff > 0 ? "+" : ""}
        {diff.toFixed(1)}
      </span>{" "}
      since your earlier check
    </p>
  );
}
