"use client";

import { type ReactNode, useId } from "react";

import type { LiveScoreFormPage } from "@/lib/analytics-events";

import { LiveScoreForm } from "./LiveScoreForm";

/** The score form itself, not a link to /score: links went unclicked. Client: see AGENTS.md → Conventions. */
export function ScoreRepoCallout({
  page,
  label = "Already have an AGENTS.md? Paste a GitHub URL to score your repo.",
  className = "",
  children,
}: {
  page: LiveScoreFormPage;
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  const inputId = useId();
  return (
    <div className={`callout ${className}`}>
      <div className="flow-root text-[15px] leading-snug sm:flex sm:items-center sm:gap-3">
        <span aria-hidden="true" className="glyph size-8 bg-tip/10 text-tip max-sm:float-left max-sm:mr-2.5">
          <span className="icon-link" />
        </span>
        {/* A label, so the click visitors aimed at this line lands in the field. */}
        <label htmlFor={inputId} className="m-0 cursor-text font-semibold text-ink">
          {label}
        </label>
      </div>
      <LiveScoreForm page={page} className="mt-3" inputId={inputId} />
      {children}
    </div>
  );
}
