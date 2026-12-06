import type { LanguageGuide } from "../framework-guides/types";

export const CSHARP: LanguageGuide = {
  slug: "csharp",
  updated: "2026-12-07",
  label: "C#",
  intro:
    "Name the solution file and the SDK `global.json` pins, then the test runner: `dotnet test` takes different options under VSTest and Microsoft.Testing.Platform, so a filter copied from one can fail on the other.",
  commands: [
    {
      cmd: "dotnet build App.slnx",
      note: "a `.sln` or `.slnx`; with none given, MSBuild looks in the current directory",
    },
    {
      cmd: 'dotnet test --filter "FullyQualifiedName~OrderTests"',
      note: "VSTest syntax: `~` contains, `=` exact; a bare value means `FullyQualifiedName~value`",
    },
    {
      cmd: "dotnet test tests/App.Tests --no-build",
      note: "one test project, without rebuilding or restoring; `--list-tests` shows what it would run",
    },
    {
      cmd: "dotnet format --verify-no-changes",
      note: "exits non-zero if anything would change; style comes from `.editorconfig`",
    },
    {
      cmd: "dotnet restore --locked-mode",
      note: "fails rather than update `packages.lock.json`, if the repo uses one",
    },
  ],
  layout: [
    "The solution file, the projects in it, and which are test projects.",
    "`global.json`: the SDK version and its `rollForward` policy, and from .NET 10 `test.runner` if tests run on Microsoft.Testing.Platform.",
    "Shared MSBuild settings in `Directory.Build.props`, and package versions in `Directory.Packages.props` under Central Package Management.",
  ],
  rules: [
    "Under Central Package Management a `<PackageReference>` has no `Version`; add or bump it as a `<PackageVersion>` in `Directory.Packages.props`.",
    "MSBuild imports only the nearest `Directory.Build.props` above a project; a nested one must import its parent to keep the root settings.",
    "Say which filter syntax your tests take: TUnit, on Microsoft.Testing.Platform, doesn't support VSTest's `--filter` and takes `--treenode-filter`.",
  ],
  sources: [
    "https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-build",
    "https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test",
    "https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test-vstest",
    "https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests",
    "https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-format",
    "https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-restore",
    "https://learn.microsoft.com/en-us/dotnet/core/tools/global-json",
    "https://learn.microsoft.com/en-us/visualstudio/msbuild/customize-by-directory",
    "https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management",
  ],
};
