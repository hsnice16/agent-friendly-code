import type { LanguageGuide } from "../framework-guides/types";

export const KOTLIN: LanguageGuide = {
  slug: "kotlin",
  updated: "2026-12-19",
  label: "Kotlin",
  intro:
    "Kotlin builds run through the Gradle wrapper as Java's do, so say what differs: the Kotlin DSL scripts, the version catalog, and in a multiplatform project which targets exist and where each one's code lives.",
  commands: [
    { cmd: "./gradlew check", note: "every verification task, tests included" },
    {
      cmd: "./gradlew :app:test --tests '*LoginTest'",
      note: "one module; `--tests` takes `*` wildcards and simple class names",
    },
    {
      cmd: "./gradlew allTests",
      note: "multiplatform: every target's tests in one report; Android test reports aren't merged in",
    },
    {
      cmd: "./gradlew :app:dependencies --configuration runtimeClasspath",
      note: "the resolved versions; `dependencyInsight --dependency <name>` traces one",
    },
  ],
  layout: [
    "The modules `settings.gradle.kts` includes, and what each holds.",
    "The version catalog, `gradle/libs.versions.toml`: Gradle loads it automatically and scripts use it as `libs.<alias>`, each dash a dot.",
    "In a multiplatform module, the source sets: `commonMain` can't call JDK or other platform APIs, which go in `jvmMain`, `iosMain` and the like.",
  ],
  rules: [
    "If the repo has a catalog, add dependencies there, not as version strings in a build script.",
    "`kotlin.code.style=official` in `gradle.properties` sets only the IDE's style; ktlint and detekt are third-party, so name the one CI runs.",
    "Set the JDK with `jvmToolchain(<version>)`; on Gradle 8+, Kotlin's `jvmTarget` differing from Java's `targetCompatibility` fails the build.",
  ],
  related: ["java"],
  sources: [
    "https://docs.gradle.org/current/userguide/gradle_wrapper.html",
    "https://docs.gradle.org/current/userguide/java_testing.html",
    "https://docs.gradle.org/current/userguide/version_catalogs.html",
    "https://docs.gradle.org/current/userguide/viewing_debugging_dependencies.html",
    "https://kotlinlang.org/docs/multiplatform/multiplatform-run-tests.html",
    "https://kotlinlang.org/docs/multiplatform/multiplatform-discover-project.html",
    "https://kotlinlang.org/docs/code-style-migration-guide.html",
    "https://kotlinlang.org/docs/gradle-configure-project.html",
  ],
};
