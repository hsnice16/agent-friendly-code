const MEDAL_CLASSES = ["bg-medal-gold text-warn", "bg-medal-silver text-ink-dim", "bg-bad/8 text-bad"];

const MEDAL_LABELS = ["First place", "Second place", "Third place"];

export function Medal({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <span role="img" aria-label={MEDAL_LABELS[rank - 1]} className={`rank-box font-bold ${MEDAL_CLASSES[rank - 1]}`}>
        {rank}
      </span>
    );
  }
  // Colour and tabular figures come from the rank cell.
  return (
    <span role="img" aria-label={`Rank ${rank}`} className="rank-box">
      {rank}
    </span>
  );
}
