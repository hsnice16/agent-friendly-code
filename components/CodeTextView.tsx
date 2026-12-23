"use client";

// A short chip stays on one line; a long path or command may break anywhere,
// or it would overflow a phone-width column.
const NOWRAP_MAX = 24;

/** CodeText for a string that has code in it. */
export function CodeTextView({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 === 1 ? (
      <code
        // biome-ignore lint/suspicious/noArrayIndexKey: a static string's parts never reorder
        key={i}
        className={`code-chip ${part.length <= NOWRAP_MAX ? "whitespace-nowrap" : "[overflow-wrap:anywhere]"}`}
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}
