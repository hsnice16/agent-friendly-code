import { firstFile } from "./helpers";
import type { Signal } from "./types";

const CANDIDATES = [
  "CONTRIBUTING.md",
  "CONTRIBUTING.rst",
  "CONTRIBUTING.adoc",
  "CONTRIBUTING",
  "CONTRIBUTING.markdown",
  "CONTRIBUTING.txt",
  "CONTRIBUTING_GUIDE.md",
  ".github/CONTRIBUTING.md",
  ".github/CONTRIBUTING.rst",
  ".github/CONTRIBUTING.adoc",
  ".github/CONTRIBUTING.markdown",
  "docs/CONTRIBUTING.md",
  "docs/CONTRIBUTING.rst",
  "docs/CONTRIBUTING.adoc",
  "docs/CONTRIBUTING.markdown",
  "doc/CONTRIBUTING.md",
  "doc/CONTRIBUTING.rst",
  "doc/CONTRIBUTING.adoc",
  "doc/CONTRIBUTING.markdown",
  // A folder of guides (roc's `CONTRIBUTING/`) is entered through its README.
  "CONTRIBUTING/README.md",
];

export const contributing: Signal = {
  id: "contributing",
  label: "CONTRIBUTING guide",
  description: "A contribution workflow the agent can follow.",
  improveSuggestion: "Add CONTRIBUTING.md describing branch naming, commit style, test commands, and the PR process.",
  check: (repo) => {
    const m = firstFile(repo, CANDIDATES);

    if (m) {
      return {
        pass: 1,
        matchedPath: m,
        id: "contributing",
        detail: "Guide present",
        label: "CONTRIBUTING guide",
      };
    }

    return {
      pass: 0,
      id: "contributing",
      label: "CONTRIBUTING guide",
      detail: "No CONTRIBUTING file",
    };
  },
};
