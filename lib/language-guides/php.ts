import type { LanguageGuide } from "../framework-guides/types";

export const PHP: LanguageGuide = {
  slug: "php",
  updated: "2026-12-07",
  label: "PHP",
  intro:
    "Composer runs everything, so say which PHP versions you target, which namespaces the autoloader maps to which directories, and which `composer.json` scripts are your checks.",
  commands: [
    { cmd: "composer install", note: "installs the versions in `composer.lock`; `--no-dev` skips `require-dev`" },
    {
      cmd: "composer update vendor/package",
      note: "only that package; `-w` adds its dependencies, while a bare `update` moves everything",
    },
    {
      cmd: "vendor/bin/phpunit --filter testLogin",
      note: "tests whose name matches; reads `phpunit.xml` or `phpunit.xml.dist` from the working directory",
    },
    { cmd: "composer validate --strict", note: "checks `composer.json`; exits non-zero on warnings too" },
    { cmd: "composer dump-autoload", note: "after changing `autoload` in `composer.json`, or adding classmap classes" },
    {
      cmd: "vendor/bin/php-cs-fixer fix --dry-run --diff",
      note: "shows fixes without writing them; exit code 8 means files need fixing",
    },
  ],
  layout: [
    "The PSR-4 map in `autoload` (namespace prefix to directory), with test classes under `autoload-dev`.",
    "The PHP versions you support: `php` in `require`, and `config.platform.php`, which resolves dependencies for that version, not the local one.",
    "The test suites in `phpunit.xml`, each runnable with `--testsuite <name>`.",
  ],
  rules: [
    "Commit `composer.lock` with the change that moved it; Composer says libraries should commit it too.",
    "Never edit `vendor/`: `composer install` rebuilds it from the lock file.",
    "With `config.platform` set, Composer stops checking the real PHP; run `composer check-platform-reqs` where the code deploys.",
  ],
  sources: [
    "https://getcomposer.org/doc/01-basic-usage.md",
    "https://getcomposer.org/doc/03-cli.md",
    "https://getcomposer.org/doc/04-schema.md",
    "https://getcomposer.org/doc/06-config.md",
    "https://docs.phpunit.de/en/12.4/textui.html",
    "https://cs.symfony.com/doc/usage.html",
  ],
};
