import { THEME_SCRIPT } from "@/lib/theme";

export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string built from constants, no input
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
