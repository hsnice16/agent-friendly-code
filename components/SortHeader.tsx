import { CaretDown, CaretUp } from "@phosphor-icons/react";

import type { SortDir, SortKey } from "@/lib/constants/sort";

export function SortHeader({
  label,
  sortKey,
  sorting,
  className = "",
}: {
  label: string;
  sortKey: SortKey;
  sorting?: { sort: SortKey; dir: SortDir; onSort: (sort: SortKey) => void };
  className?: string;
}) {
  const active = sorting?.sort === sortKey;
  const Caret = active && sorting?.dir === "asc" ? CaretUp : CaretDown;

  return (
    <th
      scope="col"
      aria-sort={active ? (sorting?.dir === "asc" ? "ascending" : "descending") : undefined}
      className={`text-right ${className}`}
    >
      {sorting ? (
        // The board toolbar's own menu does the same; this is where visitors click for it.
        <button
          type="button"
          onClick={() => sorting.onSort(sortKey)}
          className="tap-target inline-flex cursor-pointer items-center gap-1 uppercase tracking-[inherit] hover:text-ink"
        >
          {label}
          <Caret size={10} weight="bold" aria-hidden="true" className={active ? "text-ink" : "opacity-50"} />
        </button>
      ) : (
        label
      )}
    </th>
  );
}
