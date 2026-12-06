import type { LanguageGuide } from "../framework-guides/types";

export const RUBY: LanguageGuide = {
  slug: "ruby",
  updated: "2026-12-07",
  label: "Ruby",
  intro:
    "Bundler pins every gem in `Gemfile.lock`, so tools run through it. Say whether tests are RSpec or Minitest, how to run one, and whether the repo is an application or a gem: the lockfile rule differs.",
  commands: [
    {
      cmd: "bundle install",
      note: "installs `Gemfile.lock`; with `BUNDLE_FROZEN=true`, as in CI, it fails rather than change the lockfile",
    },
    { cmd: "bundle exec rake", note: "the Rakefile's `default` task; say what it runs" },
    { cmd: "bundle exec rspec spec/models/user_spec.rb:42", note: "the example or group defined at that line" },
    { cmd: "bin/rails test test/models/user_test.rb:27", note: "Minitest in Rails; `-n test_name` selects by method" },
    { cmd: "bundle exec rubocop -a", note: "safe corrections only; `-A` also applies ones that can change behaviour" },
  ],
  layout: [
    'The Ruby version: `.ruby-version`, or `ruby` in the `Gemfile`, which can read that file with `ruby file: ".ruby-version"`.',
    "For a gem, runtime dependencies in the `.gemspec`, pulled into the `Gemfile` by `gemspec`; development gems in the `Gemfile`.",
    "Where tests live (`spec/` for RSpec, `test/` for Minitest) and the helper each test file requires.",
  ],
  rules: [
    "Run tools with `bundle exec` or the `bin/` binstubs; a bare `rspec` can load gem versions other than the locked ones.",
    "Commit `Gemfile.lock` in an application. Bundler advises against it for a gem, whose users never see it.",
    "RuboCop uses the first `.rubocop.yml` found walking up from each file; a nested one needs `inherit_from` to keep the root's settings.",
  ],
  sources: [
    "https://guides.rubygems.org/command-reference/bundle-config/",
    "https://guides.rubygems.org/command-reference/bundle-exec/",
    "https://guides.rubygems.org/gemfile/",
    "https://guides.rubygems.org/gemfile-and-gemspec/",
    "https://guides.rubygems.org/faqs/",
    "https://ruby.github.io/rake/",
    "https://rspec.info/features/3-13/rspec-core/command-line/line-number-appended-to-path/",
    "https://guides.rubyonrails.org/testing.html",
    "https://docs.rubocop.org/rubocop/latest/usage/autocorrect.html",
    "https://docs.rubocop.org/rubocop/latest/configuration.html",
  ],
};
