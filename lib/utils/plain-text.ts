/** For FAQPage and HowTo JSON-LD, which take plain text: the backticks are markup for CodeText. */
export function plainText(text: string): string {
  return text.replaceAll("`", "");
}
