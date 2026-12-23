import { LinkedTextView } from "./LinkedTextView";

/** CodeText plus `[label](url)` links, so a fact can cite the page that states it. Inside a code span, link syntax stays text. */
export function LinkedText({ text }: { text: string }) {
  // As in CodeText: plain text costs less than the view's reference.
  return /[`[]/.test(text) ? <LinkedTextView text={text} /> : text;
}
