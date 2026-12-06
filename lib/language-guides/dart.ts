import type { LanguageGuide } from "../framework-guides/types";

export const DART: LanguageGuide = {
  slug: "dart",
  updated: "2026-12-07",
  label: "Dart",
  intro:
    "Say whether it's Flutter, which runs through `flutter` rather than `dart`, which files are generated and by what, and whether the analyzer's info-level lints fail CI. By default they don't.",
  commands: [
    {
      cmd: "dart pub get --enforce-lockfile",
      note: "fails if `pubspec.lock` doesn't exactly resolve `pubspec.yaml`; `flutter pub get` in Flutter",
    },
    { cmd: "dart analyze --fatal-infos", note: "errors and warnings fail by default; this fails on infos (lints) too" },
    {
      cmd: "dart test test/parser_test.dart --name 'empty input'",
      note: "one file, tests whose name contains the string",
    },
    { cmd: "flutter test", note: "for Flutter code, in place of `dart test`" },
    {
      cmd: "dart format -o none --set-exit-if-changed .",
      note: "writes nothing; exits 1 if any file would change",
    },
    {
      cmd: "dart run build_runner build",
      note: "regenerates `*.g.dart` and other builder outputs; `--only-check` fails if they're stale",
    },
  ],
  layout: [
    "In a pub workspace, the `workspace:` list in the root `pubspec.yaml`; members set `resolution: workspace` and share one `pubspec.lock`.",
    "`analysis_options.yaml` and the rule set it includes, such as `package:lints/recommended.yaml` or `package:flutter_lints/flutter.yaml`.",
    "Which files are generated, the builder behind each, and whether they're committed.",
  ],
  rules: [
    "Don't edit generated files; change the source and rerun `build_runner`, which overwrites manual edits.",
    "Commit `pubspec.lock` for an application, not for a library package.",
    "A published package must include its generated files: users can't run the build step.",
  ],
  sources: [
    "https://dart.dev/tools/pub/cmd/pub-get",
    "https://dart.dev/tools/dart-analyze",
    "https://dart.dev/tools/dart-test",
    "https://dart.dev/tools/dart-format",
    "https://dart.dev/tools/build_runner",
    "https://pub.dev/packages/build_runner/changelog",
    "https://dart.dev/tools/pub/workspaces",
    "https://dart.dev/tools/analysis",
    "https://dart.dev/tools/pub/private-files",
  ],
};
