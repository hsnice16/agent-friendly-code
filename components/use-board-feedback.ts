"use client";

import {
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { track } from "@/lib/analytics-events";
import { type BoardQuery, type BoardRow, cleanQuery, viewBoard } from "@/lib/board";
import { isBoardPath, isPlainClick, readBoardLocation, writeBoardLocation } from "@/lib/board-location";
import type { ModelId } from "@/lib/scoring/weights";
import { boardBasePath } from "@/lib/utils/leaderboard-href";
import type { FilterChange } from "./BoardFilters";

/**
 * The board's query, and the last one asked for. `query` lags `asked` while a transition
 * renders, so a change built on `query` would undo the one just before it.
 */
export function useBoardQuery(initial: BoardQuery) {
  const [query, set] = useState(initial);
  const asked = useRef(initial);
  const setQuery = useCallback((next: BoardQuery) => {
    asked.current = next;
    set(next);
  }, []);
  // In a transition, so the control answers before the rows re-render, and a
  // keystroke that lands first drops the render for the one before it.
  const showQuery = useCallback((next: BoardQuery) => {
    asked.current = next;
    startTransition(() => set(next));
  }, []);
  return { query, asked, setQuery, showQuery };
}

// Long enough to skip the keystrokes of one word; GA, screen readers and the
// address bar only hear about the query someone settled on.
export const SEARCH_SETTLE_MS = 350;

/**
 * One `search` event per settled query, counted once the rows exist: a filter
 * or sort change re-counts but isn't a new search.
 */
export function useSearchTracking(
  settledQ: string,
  rows: BoardRow[] | null,
  model: string,
  queryRef: RefObject<BoardQuery>,
) {
  const tracked = useRef<string | null>(null);
  useEffect(() => {
    if (!settledQ || !rows) return;
    const key = `${model}:${settledQ}`;
    if (tracked.current === key) return;
    tracked.current = key;
    const results = viewBoard(rows, { ...queryRef.current, q: settledQ }).total;
    track({ name: "search", search_term: settledQ, results, board: model });
  }, [settledQ, rows, model, queryRef]);
}

/** Rows change in place, with no page load to tell a screen reader. */
export function useResultAnnouncement(
  recut: boolean,
  { total, page = 1, totalPages = 1 }: { total?: number; page?: number; totalPages?: number } = {},
): string {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!recut || total == null) {
      setText("");
      return;
    }
    const found = total === 0 ? "No repos match." : `${total} ${total === 1 ? "repo" : "repos"} match`;
    const where = totalPages > 1 ? `, page ${page} of ${totalPages}.` : ".";
    const t = setTimeout(() => setText(total === 0 ? found : found + where), SEARCH_SETTLE_MS);
    return () => clearTimeout(t);
  }, [recut, total, page, totalPages]);
  return text;
}

/** The address's query, or a search typed before the page hydrated. */
export function withEarlySearch(read: BoardQuery): BoardQuery {
  const box = document.getElementById("repo-search") as HTMLInputElement | null;
  return read.q || !box?.value ? read : { ...read, q: cleanQuery(box.value), page: 1 };
}

/**
 * Address changes the board must follow itself: Back and Forward between pages of a
 * re-cut board, and a link to this very page (the logo, "Home"). A re-cut only rewrites
 * the address, so Next still thinks it's on the plain page and such a link does nothing.
 */
export function useBoardAddress(model: ModelId | "overall", onRead: (query: BoardQuery) => void) {
  const handler = useRef(onRead);
  handler.current = onRead;
  useEffect(() => {
    const route = window.location.pathname;
    const onPop = () => {
      if (isBoardPath(boardBasePath(model))) handler.current(readBoardLocation());
    };
    // Captured, so Next's Link sees the click already handled.
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || !isPlainClick(e) || a.target || a.hash || a.closest("[data-board-client]")) return;
      if (a.origin !== window.location.origin || a.pathname !== route) return;
      if (a.search === window.location.search && window.location.pathname === route) return;
      e.preventDefault();
      writeBoardLocation(a.pathname + a.search, "push");
      onPop();
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("click", onClick, true);
    };
  }, [model]);
}

type BoardHandlers = {
  clearSearch: () => void;
  clearBadge: () => void;
  onPageClick: (page: number, e: ReactMouseEvent) => void;
  onFilter: (change: FilterChange) => void;
};

/** Stable for BoardResults' memo; they call whichever handlers the latest render made. */
export function useStableHandlers(latest: BoardHandlers): BoardHandlers {
  const handlers = useRef(latest);
  useLayoutEffect(() => {
    handlers.current = latest;
  });
  return useMemo(
    () => ({
      clearSearch: () => handlers.current.clearSearch(),
      clearBadge: () => handlers.current.clearBadge(),
      onPageClick: (page, e) => handlers.current.onPageClick(page, e),
      onFilter: (change) => handlers.current.onFilter(change),
    }),
    [],
  );
}
