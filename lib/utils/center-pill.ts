/** Scrolls a pill row to its selected pill. scrollLeft, not scrollIntoView, which can also move the page. */
export function centerPill(row: HTMLElement | null, pill: HTMLElement | null | undefined): void {
  if (!row || !pill || row.scrollWidth <= row.clientWidth) return;
  row.scrollLeft = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
}
