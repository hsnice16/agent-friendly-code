import type { LanguageGuide } from "../framework-guides/types";

export const JAVASCRIPT: LanguageGuide = {
  slug: "javascript",
  updated: "2026-12-19",
  label: "JavaScript",
  intro:
    "With no type checker, the mistakes are at runtime: say which Node versions you support, whether `.js` files are ES modules or CommonJS, and which `package.json` scripts are the real checks.",
  commands: [
    { cmd: "npm test -- <args>", note: "runs `scripts.test`; arguments after `--` go to the script, not npm" },
    {
      cmd: "npm test -w <pkg>",
      note: "one workspace; `--workspaces --if-present` runs it in each that has the script",
    },
    {
      cmd: "node --test",
      note: "finds `*.test.js`, `test-*.js`, files under `test/` and similar; each file in its own process",
    },
    {
      cmd: 'node --test --test-name-pattern="login"',
      note: "only tests whose name matches; the pattern is a JavaScript regex",
    },
    { cmd: "npm ls <pkg>", note: "every installed copy and the path to it; `npm explain <pkg>` says why it's there" },
  ],
  layout: [
    "`type` in `package.json`: `module` makes `.js` files ES modules, and without it they are CommonJS; `.mjs` and `.cjs` ignore it.",
    "The Node versions you support, and whether code ships as written or through a build step into `dist/`.",
    "The public entry points: `exports` (or `main`) in `package.json`.",
  ],
  rules: [
    "`engines` only warns, and only when the package is installed as a dependency, unless `engine-strict` is set; `devEngines` fails `install`, `ci` and `run`.",
    "In ES modules a relative import needs its file extension, and `__dirname` becomes `import.meta.dirname` (Node 20.11+).",
    "With `exports` set, consumers can import only the subpaths it lists; adding it, or dropping a subpath, breaks them.",
  ],
  related: ["typescript"],
  sources: [
    "https://docs.npmjs.com/cli/v11/commands/npm-run",
    "https://docs.npmjs.com/cli/v11/commands/npm-ls",
    "https://docs.npmjs.com/cli/v11/configuring-npm/package-json",
    "https://nodejs.org/api/test.html",
    "https://nodejs.org/api/packages.html",
    "https://nodejs.org/api/esm.html",
  ],
};
