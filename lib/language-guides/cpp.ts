import type { LanguageGuide } from "../framework-guides/types";

export const CPP: LanguageGuide = {
  slug: "cpp",
  updated: "2026-12-07",
  label: "C++",
  intro:
    "CMake builds differ in how they are configured, so name the preset or cache options CI uses and where dependencies come from (a `vcpkg.json` manifest, Conan, `FetchContent`). An agent that configures differently is testing another build.",
  commands: [
    { cmd: "cmake --preset <name>", note: "configure from `CMakePresets.json`; `cmake --list-presets` lists them" },
    { cmd: "cmake --build --preset <name>", note: "build with that preset; `--target <tgt>` builds one target" },
    { cmd: "ctest --preset <name>", note: "the test preset; `outputOnFailure` in it equals `--output-on-failure`" },
    {
      cmd: "ctest --test-dir build -R <regex> --output-on-failure",
      note: "tests whose name matches; prints a test's output only if it fails",
    },
    {
      cmd: "cmake --fresh --preset <name>",
      note: "discards the cache and reconfigures, after changing a cache option",
    },
    {
      cmd: "clang-format --dry-run --Werror <files>",
      note: "fails on unformatted code; reads the nearest `.clang-format` above each file",
    },
  ],
  layout: [
    "`CMakePresets.json` is committed; `CMakeUserPresets.json` is each developer's own and stays out of git.",
    "The build directory, and which generated files land there (configured headers, `compile_commands.json`).",
    "The C++ standard (`CMAKE_CXX_STANDARD` or `target_compile_features`) and the compilers CI builds with.",
  ],
  rules: [
    "`ctest` runs only tests registered with `add_test()` or `gtest_discover_tests()`; a test source never registered never runs.",
    "With a multi-config generator (Visual Studio, Xcode, Ninja Multi-Config), pass `--config` to the build and `-C` to `ctest`.",
    "clang-tidy and clangd read `compile_commands.json`; `CMAKE_EXPORT_COMPILE_COMMANDS=ON` writes it, with Makefile and Ninja generators only.",
  ],
  sources: [
    "https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html",
    "https://cmake.org/cmake/help/latest/manual/cmake.1.html",
    "https://cmake.org/cmake/help/latest/manual/ctest.1.html",
    "https://cmake.org/cmake/help/latest/command/add_test.html",
    "https://cmake.org/cmake/help/latest/module/GoogleTest.html",
    "https://cmake.org/cmake/help/latest/manual/cmake-generators.7.html",
    "https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html",
    "https://cmake.org/cmake/help/latest/module/FetchContent.html",
    "https://learn.microsoft.com/en-us/vcpkg/reference/vcpkg-json",
    "https://clang.llvm.org/docs/ClangFormat.html",
    "https://clang.llvm.org/docs/JSONCompilationDatabase.html",
  ],
};
