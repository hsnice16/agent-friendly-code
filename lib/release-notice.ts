const KEY = "afc:release-seen";

// Client-only: there are no accounts, and a server-side flag would make the
// home page uncacheable to personalise one line of chrome.

/**
 * True once per release, and only for a visitor who was here before it: to a
 * first-time visitor "what's new" is noise over the score box. Storing the
 * version, not a flag, lets the next release show without a reset.
 */
export function shouldAnnounceRelease(version: string): boolean {
  try {
    const seen = window.localStorage.getItem(KEY);
    if (seen === version) return false;
    window.localStorage.setItem(KEY, version);
    return seen !== null;
  } catch {
    // Private mode / storage disabled. Announcing every visit is a worse
    // failure than announcing none.
    return false;
  }
}
