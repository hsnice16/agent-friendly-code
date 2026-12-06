import type { LanguageGuide } from "../framework-guides/types";

export const SWIFT: LanguageGuide = {
  slug: "swift",
  updated: "2026-12-07",
  label: "Swift",
  intro:
    "Say whether the code builds as a Swift package (`Package.swift`) or an Xcode project: they take different commands. For Xcode, give the scheme and the simulator tests run on.",
  commands: [
    {
      cmd: "swift build --force-resolved-versions",
      note: "fails instead of re-resolving when `Package.resolved` is out of date",
    },
    {
      cmd: "swift test --filter ParserTests.LexerTests/testEmpty",
      note: "a regex over `Target.Case` or `Target.Case/test`; `--skip` excludes the same way",
    },
    { cmd: "swift test --list-tests", note: "prints test names in the form `--filter` takes" },
    {
      cmd: "xcodebuild test -scheme App -destination 'platform=iOS Simulator,name=iPhone 16'",
      note: "for an Xcode project; `-only-testing AppTests/LoginTests/testValid` runs one test",
    },
    {
      cmd: "swift format lint --strict --recursive .",
      note: "in the toolchain since Swift 6; `--strict` fails on warnings; reads the nearest `.swift-format`",
    },
  ],
  layout: [
    "The `// swift-tools-version:` first line of `Package.swift`: the oldest Swift compiler that can build the package.",
    "The targets under `Sources/` and `Tests/`, or the Xcode schemes and test plans, and what each holds.",
    "The test framework: Swift Testing (`@Test`) or XCTest (`XCTestCase`).",
  ],
  rules: [
    "Tools version 6.0 or later builds every target in the Swift 6 language mode, with full data-race checking; a target opts out with `.swiftLanguageMode(.v5)`.",
    "Raising `swift-tools-version` cuts off older toolchains: dependency resolution skips any package version that needs newer tools.",
    "Change versions in `Package.swift` and let `swift package update` rewrite `Package.resolved`.",
  ],
  sources: [
    "https://docs.swift.org/latest/documentation/packagemanagerdocs/swifttest",
    "https://docs.swift.org/latest/documentation/packagemanagerdocs/settingswifttoolsversion",
    "https://docs.swift.org/latest/documentation/packagemanagerdocs/continuousintegration",
    "https://developer.apple.com/documentation/xcode/running-tests-and-interpreting-results",
    "https://github.com/swiftlang/swift-format",
    "https://www.swift.org/migration/documentation/swift-6-concurrency-migration-guide/enabledataracesafety",
  ],
};
