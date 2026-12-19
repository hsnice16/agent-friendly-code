import { BOARD_CACHE_CONTROL } from "@/lib/constants/cache";
import { getGuideStats } from "@/lib/guides/stats";
import { checksMarkdown, guidesMarkdown } from "@/lib/llms-full";
import { APP_DESCRIPTION, APP_NAME, APP_URL } from "@/lib/version";

export const dynamic = "force-static";

export function GET(): Response {
  const body = `# ${APP_NAME}: full guides and checks

> ${APP_DESCRIPTION}

The full text of every guide and check page, for agents that read one file instead of the site. The index is ${APP_URL}/llms.txt.

# Guides

${guidesMarkdown(getGuideStats())}

# Checks

${checksMarkdown()}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": BOARD_CACHE_CONTROL },
  });
}
