"use client";

import { percent } from "@/lib/utils/format";

import { keepFileCase } from "./Panel";

/** One month: its day as shown, the repos tracked, then a count per column. */
export type AdoptionRow = [day: string, repos: number, ...counts: number[]];

/** The chart's accessible equivalent, a month at a time, newest first; every snapshot is in the CSV. */
export function AdoptionTable({ columns, rows, csvHref }: { columns: string[]; rows: AdoptionRow[]; csvHref: string }) {
  return (
    <details className="mt-3 text-[13px] text-muted">
      <summary className="-my-2.5 cursor-pointer py-2.5 hover:text-ink">Numbers by month</summary>
      <section
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region
        tabIndex={0}
        aria-label="Numbers by month"
        className="mt-2 table-wrap"
      >
        <table className="data-table text-[13px] tabular-nums">
          <caption className="sr-only">
            Repos with each agent instructions file: the first snapshot of each month, and the latest
          </caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col" className="text-right">
                Repos
              </th>
              {columns.map((c) => (
                <th key={c} scope="col" className="text-right">
                  {keepFileCase(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-ink-dim">
            {rows.map(([day, repos, ...counts]) => (
              <tr key={day}>
                <th scope="row" className="whitespace-nowrap font-normal">
                  {day}
                </th>
                <td className="text-right">{repos}</td>
                {counts.map((n, i) => (
                  <td key={columns[i]} className="whitespace-nowrap text-right">
                    {n} <span className="text-muted">({percent(n, repos)})</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="mt-2 mb-0">
        Every snapshot day:{" "}
        <a href={csvHref} download className="prose-link">
          the CSV
        </a>
        .
      </p>
    </details>
  );
}
