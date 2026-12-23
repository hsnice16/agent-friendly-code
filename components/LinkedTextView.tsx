"use client";

import { CodeTextView } from "./CodeTextView";
import { ExternalLink } from "./ExternalLink";
import { IntentLink } from "./IntentLink";

// Only absolute https or site paths, so copy can't smuggle in a javascript: URL.
// `//host` and `/\host` are other origins to a browser, so a second slash is refused.
const LINK = /\[([^\]]+)\]\(((?:https:\/\/|\/(?![/\\]))[^)\s]+)\)/g;

function linked(text: string, key: number): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, href] = m;
    parts.push(text.slice(last, m.index));
    parts.push(
      href.startsWith("/") ? (
        <IntentLink key={`${key}-${m.index}`} href={href} className="prose-link">
          {label}
        </IntentLink>
      ) : (
        <ExternalLink key={`${key}-${m.index}`} href={href} title={href}>
          {label}
        </ExternalLink>
      ),
    );
    last = m.index + whole.length;
  }
  parts.push(text.slice(last));
  return parts;
}

/** LinkedText for a string that has code or a link in it. */
export function LinkedTextView({ text }: { text: string }) {
  return text.split("`").flatMap((part, i): React.ReactNode[] =>
    // biome-ignore lint/suspicious/noArrayIndexKey: a static string's parts never reorder
    i % 2 === 1 ? [<CodeTextView key={`c${i}`} text={`\`${part}\``} />] : linked(part, i),
  );
}
