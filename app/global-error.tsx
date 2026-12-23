"use client";

import { useLayoutEffect } from "react";

import { restoreTheme } from "@/lib/theme";

import "./globals.css";

// Shown only when the root layout itself throws, so it renders its own document.
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useLayoutEffect(restoreTheme, []);

  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <main className="mx-auto max-w-[1080px] px-3 py-10 sm:px-6">
          <h1 className="m-0 text-[19px] font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 max-w-[64ch] text-[14.5px] text-ink-dim">
            It was our error, not something you did. Trying again usually works.
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-4">
            <button type="button" onClick={retry} className="btn-primary">
              Try again
            </button>
            {/* A full load, not <Link>: client navigation would reuse the layout that just threw. */}
            <a href="/" className="text-[14px] dim-link">
              ← back to the leaderboard
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
