import { prefetchBoardData } from "@/lib/use-board-data";

const BUTTON = "tap-target prose-link";

/** Shown in place of the rows when a re-cut can't be computed. */
export function BoardNotice({ reason }: { reason: "error" | "stale" }) {
  if (reason === "stale") {
    return (
      <>
        <span role="alert">The leaderboard was just updated.</span>{" "}
        <button type="button" onClick={() => window.location.reload()} className={BUTTON}>
          Reload the page
        </button>
        .
      </>
    );
  }
  return (
    <>
      <span role="alert">Couldn&rsquo;t load the leaderboard.</span>{" "}
      <button
        type="button"
        onClick={(e) => {
          prefetchBoardData();
          // This button goes away. From the keyboard only: on a phone the focus would open its keyboard.
          if (e.detail === 0) document.getElementById("repo-search")?.focus({ preventScroll: true });
        }}
        className={BUTTON}
      >
        Try again
      </button>
      .
    </>
  );
}
