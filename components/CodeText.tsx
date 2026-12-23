import { CodeTextView } from "./CodeTextView";

export function CodeText({ text }: { text: string }) {
  // Plain text skips the view: its reference would outweigh the string in the payload.
  return text.includes("`") ? <CodeTextView text={text} /> : text;
}
