import { checkPath } from "../utils/check-slug";
import { guidePath } from "../utils/guide-path";
import { modelPath } from "../utils/leaderboard-href";
import type { CheckContent } from "./types";

const AGENTS_MD = `[AGENTS.md](${checkPath("agents_md")})`;

export const REPO_BASIC_CHECKS: Record<string, CheckContent> = {
  readme: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "README: how much a repo needs for AI coding agents",
    description:
      "Why a detailed README helps AI coding agents, how we score README length, and how popular open source repos compare.",
    what: "The README is the first file anyone opens, agents included. This check looks for one at the repo root, or failing that a `README.md` in `.github/` or `docs/`, and measures its length.",
    why: `An agent starts every task knowing nothing about the project. A README covering what it does, how to install it and how the code is laid out saves reading file by file. [Grok Build's profile](${modelPath("cursor")}) gives the README its top weight.`,
    scoring: [
      "Full pass: a README (`.md`, `.markdown`, `.rst`, `.adoc`, `.asciidoc`, `.asc`, `.txt` or no extension) with 1,000 or more characters.",
      "70%: 200 to 999 characters.",
      "30%: under 200 characters.",
      "Fail: no README in any of those places.",
    ],
    fix: "Cover what the project does, how to install it, the most-used commands, and where the main code lives. That usually clears 1,000 characters.",
  },
  tests: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Test suites: why AI coding agents need tests they can find",
    description:
      "Why AI coding agents depend on a test suite, how we detect tests in a repo, and how many popular open source repos pass.",
    what: "This check looks for tests an agent could run: a test directory, or test-named files in each language.",
    why: `Tests tell an agent whether its change worked. With them it edits, runs and corrects itself; without them it hands back code nobody has run. [Claude Code's profile](${modelPath("claude-code")}) weighs tests as heavily as AGENTS.md.`,
    scoring: [
      "Full pass: a `tests/`, `test/`, `__tests__/`, `spec/`, `specs/`, `testsuite/` or `src/test/` directory; a `tests/`, `test/`, `__tests__/`, `spec/` or `src/test/` in a top-level folder, or a source set such as `app/src/test/` or `src/commonTest/`; or a test project such as .NET's `App.Tests/` or Xcode's `AppTests/`.",
      "Full pass: a workspace member's own suite deeper down, such as `crates/<name>/tests/` or `modules/<name>/src/test/`.",
      "Full pass: test-named files within four folder levels, such as `*.test.ts`, `*_test.go`, `test_*.py`, `*Test.java`, `*_spec.rb`, `*_unittest.cc`, Perl's `t/*.t`, Git's `t/t0000-*.sh` or a root `test.js`. Tests kept beside the code are a suite too.",
      "70%: no test files, but `package.json` has a `test` script other than npm's placeholder or a bare `exit`, `true` or `echo`.",
      "Fail: none of these. We check that tests exist, not that they pass.",
    ],
    fix: `Keep tests where your language expects them and put the command that runs them, and how to run one test file, in ${AGENTS_MD}.`,
  },
  ci: {
    published: "2026-10-12",
    updated: "2026-11-27",
    title: "CI configuration: what AI coding agents learn from your pipeline",
    metaTitle: "CI config: what AI coding agents learn from your pipeline",
    description:
      "Why a CI pipeline helps AI coding agents, which CI systems we detect, and how many popular open source repos have one.",
    what: "This check looks for a CI pipeline in the repo: GitHub Actions workflows, or another CI system's config.",
    why: "A CI config records how the project is built and tested. An agent reads it for the commands a change must pass, and runs them before opening a pull request.",
    scoring: [
      "Full pass: at least one `.yml` or `.yaml` file in `.github/workflows/`.",
      "90%: a config for GitLab CI, Bitbucket Pipelines, CircleCI, Azure Pipelines, Travis CI, Jenkins, Buildkite, AppVeyor, Cirrus, Drone, Semaphore, Cloud Build, CodeBuild, Bitrise, Codemagic, SourceHut, Zuul, OneDev or TeamCity, a `.woodpecker.yml`, or a Woodpecker, Forgejo, Gitea or Tekton folder holding at least one YAML file.",
      "Fail: none of these. We do not check what the pipeline runs.",
    ],
    fix: "Add a workflow that runs tests and the linter on every pull request, using the commands you document for local use.",
  },
  linter: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Linter and formatter config: instant feedback for AI coding agents",
    metaTitle: "Linters and formatters: instant feedback for AI agents",
    description:
      "Why a committed linter or formatter config helps AI coding agents, which tools we detect, and how many popular open source repos have one.",
    what: "This check looks for a committed linter or formatter config: ESLint, Prettier, Biome, Ruff, rustfmt, Clippy, golangci-lint, RuboCop, clang-format, Checkstyle and dozens of others across languages.",
    why: "A linter makes style checkable: the agent runs it and fixes the errors instead of copying the nearest file. Aider lints every file it edits by default, but with its built-in linters unless `lint-cmd` runs yours.",
    scoring: [
      "Full pass: a config file for a supported tool, at the repo root, in a top-level folder such as `src/`, or in a package under `apps/`, `crates/`, `libs/`, `modules/`, `packages/` or `services/`.",
      "Also a full pass: linter settings inside a shared file, such as a `[tool.ruff]`, `[tool.black]`, `[tool.flake8]`, `[tool.pylint]`, `[tool.isort]` or `[tool.mypy]` section in `pyproject.toml`, a `[flake8]` section in `tox.ini` or `setup.cfg`, `eslintConfig` or `prettier` in `package.json`, `[lints]` in `Cargo.toml`, an `addFmt` step in `build.zig`, or Spotless, Checkstyle, PMD, Error Prone, detekt or ktlint in a Gradle or Maven build file. A Checkstyle XML two folders down also counts.",
      "Also a full pass: an `.editorconfig` with `dotnet_`, `csharp_`, `visual_basic_`, `fsharp_` or `ktlint_` keys, or a `Directory.Build.props` that sets `EnforceCodeStyleInBuild`, `AnalysisLevel` or `AnalysisMode`. An `.editorconfig` with only indentation and charset settings does not count.",
      "Fail: no config found. We do not run the linter.",
    ],
    fix: `Commit your language's standard linter config and put the lint command in ${AGENTS_MD}. A linter on default settings leaves no file to find.`,
  },
  deps_manifest: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Dependency manifests: letting AI coding agents rebuild your environment",
    metaTitle: "Dependency manifests: how AI agents rebuild your setup",
    description:
      "Why AI coding agents need a dependency manifest, which manifest files we detect, and how many popular open source repos have one.",
    what: "This check looks for a file a package manager reads to install dependencies: `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `pom.xml` and their equivalents in other languages.",
    why: "An agent in a fresh sandbox must install everything before it can run a test. A manifest makes that one command; without one, the agent guesses dependencies from imports and gets versions wrong.",
    scoring: [
      "Full pass: a manifest or lockfile at the repo root, in a top-level folder such as `src/` or `dotnet/`, or in a monorepo package such as `packages/core/`. Folders for examples, docs, tests and vendored code don't count.",
      "Fail: none found. A lockfile is not required to pass.",
    ],
    fix: "Commit the manifest at the repo root, with its lockfile so an agent installs the versions you do.",
  },
  dev_env: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Reproducible dev environments: one-command setup for AI coding agents",
    metaTitle: "Reproducible dev environments: one-command agent setup",
    description:
      "Why AI coding agents need a reproducible dev environment, which setup files we detect, and how many popular open source repos have them.",
    what: "This check looks for files that set the project up in one command: a Makefile, devcontainer (including one per folder under `.devcontainer/`), Dockerfile or compose file, Nix, Devbox or Vagrant files, a justfile, Taskfile, Rakefile, Earthfile or cargo-make file, a `Brewfile`, Gitpod config, `tox.ini`, `noxfile.py`, `pixi.toml`, mise or asdf versions, the Maven or Gradle wrapper, `bin/setup` or `script/bootstrap`, or an agent's own environment file: Devin's `.devin/blueprint.yaml`, Grok Build's `.cursor/environment.json` or Copilot's `.github/workflows/copilot-setup-steps.yml`.",
    why: `Agents on their own machine must get the project working there first. Devin starts from a VM with the repo, tools and dependencies already set up, per Cognition's environment docs, as do Grok Build's cloud agents, so [Devin's profile](${modelPath("devin")}) weighs a runnable environment above CI. A setup written as a file is one an agent can run.`,
    scoring: [
      "Full pass: two or more of these, each tool counted once.",
      "70%: exactly one. A language toolchain that fetches dependencies and builds in one command counts as one: `Cargo.toml`, `go.mod`, `Package.swift`, `pubspec.yaml`, `build.zig`, a .NET solution or project, and their equivalents in Haskell, Crystal, Erlang, Elixir (a `setup` alias in `mix.exs`), Elm, Gleam, Deno, Nim, PureScript, D, Fortran, Ada, Scala, Bazel, uv, Poetry and PDM.",
      "60%: none, but `package.json` defines three or more scripts.",
      "Fail: none of the above. We do not check that the setup works.",
    ],
    fix: "Add a Makefile or justfile with `setup`, `test` and `lint` targets, and a devcontainer or Dockerfile that installs the toolchain.",
  },
  type_config: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Type configuration: static types help AI coding agents read code",
    metaTitle: "Type config: static types help AI coding agents read code",
    description:
      "Why static types help AI coding agents, how we detect type checking in a repo, and how many popular open source repos have it.",
    what: "This check asks whether the code is statically typed: a type-checker config for JavaScript, TypeScript, Python, PHP, Ruby or Luau, or a language typed by design.",
    why: `Types tell an agent what a function takes and returns without running it, so it can follow a call across files and catch a wrong argument before the tests do. [Grok Build's profile](${modelPath("cursor")}) gives type config its top weight.`,
    scoring: [
      "Full pass: a type-checker config, such as `tsconfig.json` or `tsconfig.base.json`, `jsconfig.json`, `deno.json`, `.flowconfig`, `mypy.ini`, `pyrightconfig.json`, `pyrefly.toml`, `ty.toml`, a type-checker section in `pyproject.toml` or `setup.cfg`, PHPStan or Psalm, Sorbet or Steep, or Luau's `.luaurc`.",
      "Full pass: a build file for a typed language: Rust, Go, Java, Kotlin, Scala, Swift and Objective-C (an Xcode project counts), C#, F#, C and C++, OCaml, Haskell, Zig, Dart, Crystal, Nim, Gleam, Elm, PureScript, ReScript, V, D, Fortran or Ada. C and C++ build files don't count in a Python package built with meson-python or scikit-build: they compile its extensions.",
      "Either one at the repo root, in a top-level folder such as `src/`, or in a monorepo package such as `packages/core/`.",
      "Fail: neither.",
    ],
    fix: "TypeScript or JavaScript: commit a `tsconfig.json` or `jsconfig.json`. Python: add mypy or Pyright and commit its config. Other typed languages pass once their build file is committed.",
  },
  license: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "License files: what AI coding agents may do with your code",
    description:
      "What a license decides when AI agents copy or contribute code, which files we detect, and how license files line up with AI contribution policies.",
    what: "This check looks for a license file at the repo root: `LICENSE`, `LICENCE` or `COPYING` (bare, `.md` or `.txt`), `UNLICENSE`, `LICENSE-MIT`, `MIT-LICENSE` or another `LICENSE-<name>`, `COPYRIGHT`, a REUSE `LICENSES/` folder with at least one licence text, or a `LICENSE`, `LICENCE`, `COPYING`, `UNLICENSE` or MIT/Apache-named file inside a `license/` or `licence/` folder.",
    why: "A license tells whoever runs an agent whether the code may be copied, modified or redistributed, and on what terms a contribution is accepted. Every profile weighs it low: it doesn't change how well an agent edits code.",
    scoring: ["Full pass: any of the files above.", "Fail: none. We do not read which license it is."],
    fix: "Add a `LICENSE` file at the repo root. A license named only in `package.json` or the README does not pass.",
  },
  contributing: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "CONTRIBUTING guides: a workflow AI coding agents can follow",
    description:
      "Why a CONTRIBUTING guide helps AI coding agents, where we look for one, and how many popular open source repos have it.",
    what: "This check looks for `CONTRIBUTING.md`, `.rst`, `.adoc` or `.markdown` at the repo root, in `.github/`, `docs/` or `doc/`, a root `CONTRIBUTING`, `CONTRIBUTING.txt` or `CONTRIBUTING_GUIDE.md`, or a root `CONTRIBUTING/` folder's `README.md`.",
    why: "A contributing guide holds the rules a pull request is judged by: branch names, commit style, required checks. An agent opening pull requests needs them as much as a new contributor.",
    scoring: ["Full pass: a contributing guide in one of those places.", "Fail: none. We do not read its content."],
    fix: `Cover branch naming, commit message style, the commands to run before pushing, and how review works. Keep agent-specific rules in ${AGENTS_MD} and link the two.`,
  },
  pre_commit: {
    published: "2026-10-12",
    updated: "2026-12-25",
    title: "Do pre-commit hooks run when an AI coding agent commits?",
    metaTitle: "Pre-commit hooks for AI coding agents, and --no-verify",
    description:
      "Do pre-commit hooks run when an AI agent commits? Yes, unless it passes --no-verify. Minimal pre-commit, Husky and Lefthook configs, and how to block it.",
    what: "Yes, once the hook is installed (`pre-commit install`, or Husky's `prepare` script on `npm install`): when an AI coding agent runs `git commit`, git runs it and aborts the commit if it fails. But `git commit --no-verify` (or `-n`) skips it, so forbid that in AGENTS.md, or block it with an agent hook.",
    why: "A hook runs the formatter and linter at commit time, so an agent learns of a problem in seconds, not minutes later from a failed CI run.",
    scoring: [
      "Full pass: a config at the repo root for pre-commit or prek, Husky (`.husky/`, or the `husky` key older versions read from `package.json`), Vite+ (`.vite-hooks/`), Lefthook, simple-git-hooks, yorkie, overcommit, CaptainHook, GrumPHP, rusty-hook, cargo-husky or hk.",
      "Also a full pass: a hook script committed under git's own name, `pre-commit` or `pre-push`, within four folder levels, such as `.githooks/pre-commit`, `tools/pre-push` or `ui/.husky/pre-commit`. Repos install these with a setup script, a symlink or `core.hooksPath`.",
      "Fail: neither detected. That is not proof there are no hooks: one a build step writes into `.git/hooks` leaves no file to find.",
    ],
    fix: "Add one of the configs above, running the formatter and linter on staged files. Keep it fast; slow checks belong in CI.",
  },
  size: {
    published: "2026-10-12",
    updated: "2027-01-01",
    title: "Codebase size: how large repos strain AI coding agents",
    description:
      "Why very large repos are harder for AI coding agents, how we count files, and how popular open source repos are spread across the size bands.",
    what: "This check counts the repo's files down to 8 folders deep, skipping dotfiles, anything `.gitignore` excludes, and vendored or build folders such as `node_modules`, `vendor`, `target`, `dist` and `build`.",
    why: "An agent holds only part of a large codebase in context. The more files, the harder it is to find the right ones and the easier to miss code a change affects.",
    scoring: [
      "Full pass: 50 to 499 files.",
      "90%: under 50 files.",
      "80%: 500 to 1,999 files.",
      "50%: 2,000 to 4,999 files.",
      "20%: 5,000 files or more, or over 20,000 folders.",
    ],
    fix: `Don't shrink a project for a score. Tell the agent where to start: name the main entry points in ${AGENTS_MD}, and give [each monorepo package its own](${guidePath("agents-md-monorepo")}) instructions file.`,
  },
};
