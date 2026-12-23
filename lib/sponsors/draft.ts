export type SponsorDraft = { name: string; tagline: string; url: string };

const KEY = "afc:sponsor-draft";

/** Kept for this tab, so a buyer who backs out of checkout doesn't retype the form. */
export function saveDraft(draft: SponsorDraft): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {}
}

export function readDraft(): SponsorDraft | null {
  try {
    const d = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as Partial<SponsorDraft> | null;
    return typeof d?.name === "string" && typeof d.tagline === "string" && typeof d.url === "string"
      ? { name: d.name, tagline: d.tagline, url: d.url }
      : null;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {}
}
