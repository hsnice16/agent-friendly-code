#!/usr/bin/env node
require('./sourcemap-register.js');/******/ (() => { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 298:
/***/ ((module) => {

// A simple implementation of make-array
function makeArray (subject) {
  return Array.isArray(subject)
    ? subject
    : [subject]
}

const UNDEFINED = undefined
const EMPTY = ''
const SPACE = ' '
const ESCAPE = '\\'
const REGEX_TEST_BLANK_LINE = /^\s+$/
const REGEX_INVALID_TRAILING_BACKSLASH = /(?:[^\\]|^)\\$/
const REGEX_REPLACE_LEADING_EXCAPED_EXCLAMATION = /^\\!/
const REGEX_REPLACE_LEADING_EXCAPED_HASH = /^\\#/
const REGEX_SPLITALL_CRLF = /\r?\n/g

// Invalid:
// - /foo,
// - ./foo,
// - ../foo,
// - .
// - ..
// Valid:
// - .foo
const REGEX_TEST_INVALID_PATH = /^\.{0,2}\/|^\.{1,2}$/

const REGEX_TEST_TRAILING_SLASH = /\/$/

const SLASH = '/'

// Do not use ternary expression here, since "istanbul ignore next" is buggy
let TMP_KEY_IGNORE = 'node-ignore'
/* istanbul ignore else */
if (typeof Symbol !== 'undefined') {
  TMP_KEY_IGNORE = Symbol.for('node-ignore')
}
const KEY_IGNORE = TMP_KEY_IGNORE

const define = (object, key, value) => {
  Object.defineProperty(object, key, {value})
  return value
}

const REGEX_REGEXP_RANGE = /([0-z])-([0-z])/g

const RETURN_FALSE = () => false

// Sanitize the range of a regular expression
// The cases are complicated, see test cases for details
const sanitizeRange = range => range.replace(
  REGEX_REGEXP_RANGE,
  (match, from, to) => from.charCodeAt(0) <= to.charCodeAt(0)
    ? match
    // Invalid range (out of order) which is ok for gitignore rules but
    //   fatal for JavaScript regular expression, so eliminate it.
    : EMPTY
)

// See fixtures #59
const cleanRangeBackSlash = slashes => {
  const {length} = slashes
  return slashes.slice(0, length - length % 2)
}

// > If the pattern ends with a slash,
// > it is removed for the purpose of the following description,
// > but it would only find a match with a directory.
// > In other words, foo/ will match a directory foo and paths underneath it,
// > but will not match a regular file or a symbolic link foo
// >  (this is consistent with the way how pathspec works in general in Git).
// '`foo/`' will not match regular file '`foo`' or symbolic link '`foo`'
// -> ignore-rules will not deal with it, because it costs extra `fs.stat` call
//      you could use option `mark: true` with `glob`

// '`foo/`' should not continue with the '`..`'
const REPLACERS = [

  [
    // Remove BOM
    // TODO:
    // Other similar zero-width characters?
    /^\uFEFF/,
    () => EMPTY
  ],

  // > Trailing spaces are ignored unless they are quoted with backslash ("\")
  [
    // (a\ ) -> (a )
    // (a  ) -> (a)
    // (a ) -> (a)
    // (a \ ) -> (a  )
    /((?:\\\\)*?)(\\?\s+)$/,
    (_, m1, m2) => m1 + (
      m2.indexOf('\\') === 0
        ? SPACE
        : EMPTY
    )
  ],

  // Replace (\ ) with ' '
  // (\ ) -> ' '
  // (\\ ) -> '\\ '
  // (\\\ ) -> '\\ '
  [
    /(\\+?)\s/g,
    (_, m1) => {
      const {length} = m1
      return m1.slice(0, length - length % 2) + SPACE
    }
  ],

  // Escape metacharacters
  // which is written down by users but means special for regular expressions.

  // > There are 12 characters with special meanings:
  // > - the backslash \,
  // > - the caret ^,
  // > - the dollar sign $,
  // > - the period or dot .,
  // > - the vertical bar or pipe symbol |,
  // > - the question mark ?,
  // > - the asterisk or star *,
  // > - the plus sign +,
  // > - the opening parenthesis (,
  // > - the closing parenthesis ),
  // > - and the opening square bracket [,
  // > - the opening curly brace {,
  // > These special characters are often called "metacharacters".
  [
    /[\\$.|*+(){^]/g,
    match => `\\${match}`
  ],

  [
    // > a question mark (?) matches a single character
    /(?!\\)\?/g,
    () => '[^/]'
  ],

  // leading slash
  [

    // > A leading slash matches the beginning of the pathname.
    // > For example, "/*.c" matches "cat-file.c" but not "mozilla-sha1/sha1.c".
    // A leading slash matches the beginning of the pathname
    /^\//,
    () => '^'
  ],

  // replace special metacharacter slash after the leading slash
  [
    /\//g,
    () => '\\/'
  ],

  [
    // > A leading "**" followed by a slash means match in all directories.
    // > For example, "**/foo" matches file or directory "foo" anywhere,
    // > the same as pattern "foo".
    // > "**/foo/bar" matches file or directory "bar" anywhere that is directly
    // >   under directory "foo".
    // Notice that the '*'s have been replaced as '\\*'
    /^\^*\\\*\\\*\\\//,

    // '**/foo' <-> 'foo'
    () => '^(?:.*\\/)?'
  ],

  // starting
  [
    // there will be no leading '/'
    //   (which has been replaced by section "leading slash")
    // If starts with '**', adding a '^' to the regular expression also works
    /^(?=[^^])/,
    function startingReplacer () {
      // If has a slash `/` at the beginning or middle
      return !/\/(?!$)/.test(this)
        // > Prior to 2.22.1
        // > If the pattern does not contain a slash /,
        // >   Git treats it as a shell glob pattern
        // Actually, if there is only a trailing slash,
        //   git also treats it as a shell glob pattern

        // After 2.22.1 (compatible but clearer)
        // > If there is a separator at the beginning or middle (or both)
        // > of the pattern, then the pattern is relative to the directory
        // > level of the particular .gitignore file itself.
        // > Otherwise the pattern may also match at any level below
        // > the .gitignore level.
        ? '(?:^|\\/)'

        // > Otherwise, Git treats the pattern as a shell glob suitable for
        // >   consumption by fnmatch(3)
        : '^'
    }
  ],

  // two globstars
  [
    // Use lookahead assertions so that we could match more than one `'/**'`
    /\\\/\\\*\\\*(?=\\\/|$)/g,

    // Zero, one or several directories
    // should not use '*', or it will be replaced by the next replacer

    // Check if it is not the last `'/**'`
    (_, index, str) => index + 6 < str.length

      // case: /**/
      // > A slash followed by two consecutive asterisks then a slash matches
      // >   zero or more directories.
      // > For example, "a/**/b" matches "a/b", "a/x/b", "a/x/y/b" and so on.
      // '/**/'
      ? '(?:\\/[^\\/]+)*'

      // case: /**
      // > A trailing `"/**"` matches everything inside.

      // #21: everything inside but it should not include the current folder
      : '\\/.+'
  ],

  // normal intermediate wildcards
  [
    // Never replace escaped '*'
    // ignore rule '\*' will match the path '*'

    // 'abc.*/' -> go
    // 'abc.*'  -> skip this rule,
    //    coz trailing single wildcard will be handed by [trailing wildcard]
    /(^|[^\\]+)(\\\*)+(?=.+)/g,

    // '*.js' matches '.js'
    // '*.js' doesn't match 'abc'
    (_, p1, p2) => {
      // 1.
      // > An asterisk "*" matches anything except a slash.
      // 2.
      // > Other consecutive asterisks are considered regular asterisks
      // > and will match according to the previous rules.
      const unescaped = p2.replace(/\\\*/g, '[^\\/]*')
      return p1 + unescaped
    }
  ],

  [
    // unescape, revert step 3 except for back slash
    // For example, if a user escape a '\\*',
    // after step 3, the result will be '\\\\\\*'
    /\\\\\\(?=[$.|*+(){^])/g,
    () => ESCAPE
  ],

  [
    // '\\\\' -> '\\'
    /\\\\/g,
    () => ESCAPE
  ],

  [
    // > The range notation, e.g. [a-zA-Z],
    // > can be used to match one of the characters in a range.

    // `\` is escaped by step 3
    /(\\)?\[([^\]/]*?)(\\*)($|\])/g,
    (match, leadEscape, range, endEscape, close) => leadEscape === ESCAPE
      // '\\[bar]' -> '\\\\[bar\\]'
      ? `\\[${range}${cleanRangeBackSlash(endEscape)}${close}`
      : close === ']'
        ? endEscape.length % 2 === 0
          // A normal case, and it is a range notation
          // '[bar]'
          // '[bar\\\\]'
          ? `[${sanitizeRange(range)}${endEscape}]`
          // Invalid range notaton
          // '[bar\\]' -> '[bar\\\\]'
          : '[]'
        : '[]'
  ],

  // ending
  [
    // 'js' will not match 'js.'
    // 'ab' will not match 'abc'
    /(?:[^*])$/,

    // WTF!
    // https://git-scm.com/docs/gitignore
    // changes in [2.22.1](https://git-scm.com/docs/gitignore/2.22.1)
    // which re-fixes #24, #38

    // > If there is a separator at the end of the pattern then the pattern
    // > will only match directories, otherwise the pattern can match both
    // > files and directories.

    // 'js*' will not match 'a.js'
    // 'js/' will not match 'a.js'
    // 'js' will match 'a.js' and 'a.js/'
    match => /\/$/.test(match)
      // foo/ will not match 'foo'
      ? `${match}$`
      // foo matches 'foo' and 'foo/'
      : `${match}(?=$|\\/$)`
  ]
]

const REGEX_REPLACE_TRAILING_WILDCARD = /(^|\\\/)?\\\*$/
const MODE_IGNORE = 'regex'
const MODE_CHECK_IGNORE = 'checkRegex'
const UNDERSCORE = '_'

const TRAILING_WILD_CARD_REPLACERS = {
  [MODE_IGNORE] (_, p1) {
    const prefix = p1
      // '\^':
      // '/*' does not match EMPTY
      // '/*' does not match everything

      // '\\\/':
      // 'abc/*' does not match 'abc/'
      ? `${p1}[^/]+`

      // 'a*' matches 'a'
      // 'a*' matches 'aa'
      : '[^/]*'

    return `${prefix}(?=$|\\/$)`
  },

  [MODE_CHECK_IGNORE] (_, p1) {
    // When doing `git check-ignore`
    const prefix = p1
      // '\\\/':
      // 'abc/*' DOES match 'abc/' !
      ? `${p1}[^/]*`

      // 'a*' matches 'a'
      // 'a*' matches 'aa'
      : '[^/]*'

    return `${prefix}(?=$|\\/$)`
  }
}

// @param {pattern}
const makeRegexPrefix = pattern => REPLACERS.reduce(
  (prev, [matcher, replacer]) =>
    prev.replace(matcher, replacer.bind(pattern)),
  pattern
)

const isString = subject => typeof subject === 'string'

// > A blank line matches no files, so it can serve as a separator for readability.
const checkPattern = pattern => pattern
  && isString(pattern)
  && !REGEX_TEST_BLANK_LINE.test(pattern)
  && !REGEX_INVALID_TRAILING_BACKSLASH.test(pattern)

  // > A line starting with # serves as a comment.
  && pattern.indexOf('#') !== 0

const splitPattern = pattern => pattern
.split(REGEX_SPLITALL_CRLF)
.filter(Boolean)

class IgnoreRule {
  constructor (
    pattern,
    mark,
    body,
    ignoreCase,
    negative,
    prefix
  ) {
    this.pattern = pattern
    this.mark = mark
    this.negative = negative

    define(this, 'body', body)
    define(this, 'ignoreCase', ignoreCase)
    define(this, 'regexPrefix', prefix)
  }

  get regex () {
    const key = UNDERSCORE + MODE_IGNORE

    if (this[key]) {
      return this[key]
    }

    return this._make(MODE_IGNORE, key)
  }

  get checkRegex () {
    const key = UNDERSCORE + MODE_CHECK_IGNORE

    if (this[key]) {
      return this[key]
    }

    return this._make(MODE_CHECK_IGNORE, key)
  }

  _make (mode, key) {
    const str = this.regexPrefix.replace(
      REGEX_REPLACE_TRAILING_WILDCARD,

      // It does not need to bind pattern
      TRAILING_WILD_CARD_REPLACERS[mode]
    )

    const regex = this.ignoreCase
      ? new RegExp(str, 'i')
      : new RegExp(str)

    return define(this, key, regex)
  }
}

const createRule = ({
  pattern,
  mark
}, ignoreCase) => {
  let negative = false
  let body = pattern

  // > An optional prefix "!" which negates the pattern;
  if (body.indexOf('!') === 0) {
    negative = true
    body = body.substr(1)
  }

  body = body
  // > Put a backslash ("\") in front of the first "!" for patterns that
  // >   begin with a literal "!", for example, `"\!important!.txt"`.
  .replace(REGEX_REPLACE_LEADING_EXCAPED_EXCLAMATION, '!')
  // > Put a backslash ("\") in front of the first hash for patterns that
  // >   begin with a hash.
  .replace(REGEX_REPLACE_LEADING_EXCAPED_HASH, '#')

  const regexPrefix = makeRegexPrefix(body)

  return new IgnoreRule(
    pattern,
    mark,
    body,
    ignoreCase,
    negative,
    regexPrefix
  )
}

class RuleManager {
  constructor (ignoreCase) {
    this._ignoreCase = ignoreCase
    this._rules = []
  }

  _add (pattern) {
    // #32
    if (pattern && pattern[KEY_IGNORE]) {
      this._rules = this._rules.concat(pattern._rules._rules)
      this._added = true
      return
    }

    if (isString(pattern)) {
      pattern = {
        pattern
      }
    }

    if (checkPattern(pattern.pattern)) {
      const rule = createRule(pattern, this._ignoreCase)
      this._added = true
      this._rules.push(rule)
    }
  }

  // @param {Array<string> | string | Ignore} pattern
  add (pattern) {
    this._added = false

    makeArray(
      isString(pattern)
        ? splitPattern(pattern)
        : pattern
    ).forEach(this._add, this)

    return this._added
  }

  // Test one single path without recursively checking parent directories
  //
  // - checkUnignored `boolean` whether should check if the path is unignored,
  //   setting `checkUnignored` to `false` could reduce additional
  //   path matching.
  // - check `string` either `MODE_IGNORE` or `MODE_CHECK_IGNORE`

  // @returns {TestResult} true if a file is ignored
  test (path, checkUnignored, mode) {
    let ignored = false
    let unignored = false
    let matchedRule

    this._rules.forEach(rule => {
      const {negative} = rule

      //          |           ignored : unignored
      // -------- | ---------------------------------------
      // negative |   0:0   |   0:1   |   1:0   |   1:1
      // -------- | ------- | ------- | ------- | --------
      //     0    |  TEST   |  TEST   |  SKIP   |    X
      //     1    |  TESTIF |  SKIP   |  TEST   |    X

      // - SKIP: always skip
      // - TEST: always test
      // - TESTIF: only test if checkUnignored
      // - X: that never happen
      if (
        unignored === negative && ignored !== unignored
        || negative && !ignored && !unignored && !checkUnignored
      ) {
        return
      }

      const matched = rule[mode].test(path)

      if (!matched) {
        return
      }

      ignored = !negative
      unignored = negative

      matchedRule = negative
        ? UNDEFINED
        : rule
    })

    const ret = {
      ignored,
      unignored
    }

    if (matchedRule) {
      ret.rule = matchedRule
    }

    return ret
  }
}

const throwError = (message, Ctor) => {
  throw new Ctor(message)
}

const checkPath = (path, originalPath, doThrow) => {
  if (!isString(path)) {
    return doThrow(
      `path must be a string, but got \`${originalPath}\``,
      TypeError
    )
  }

  // We don't know if we should ignore EMPTY, so throw
  if (!path) {
    return doThrow(`path must not be empty`, TypeError)
  }

  // Check if it is a relative path
  if (checkPath.isNotRelative(path)) {
    const r = '`path.relative()`d'
    return doThrow(
      `path should be a ${r} string, but got "${originalPath}"`,
      RangeError
    )
  }

  return true
}

const isNotRelative = path => REGEX_TEST_INVALID_PATH.test(path)

checkPath.isNotRelative = isNotRelative

// On windows, the following function will be replaced
/* istanbul ignore next */
checkPath.convert = p => p


class Ignore {
  constructor ({
    ignorecase = true,
    ignoreCase = ignorecase,
    allowRelativePaths = false
  } = {}) {
    define(this, KEY_IGNORE, true)

    this._rules = new RuleManager(ignoreCase)
    this._strictPathCheck = !allowRelativePaths
    this._initCache()
  }

  _initCache () {
    // A cache for the result of `.ignores()`
    this._ignoreCache = Object.create(null)

    // A cache for the result of `.test()`
    this._testCache = Object.create(null)
  }

  add (pattern) {
    if (this._rules.add(pattern)) {
      // Some rules have just added to the ignore,
      //   making the behavior changed,
      //   so we need to re-initialize the result cache
      this._initCache()
    }

    return this
  }

  // legacy
  addPattern (pattern) {
    return this.add(pattern)
  }

  // @returns {TestResult}
  _test (originalPath, cache, checkUnignored, slices) {
    const path = originalPath
      // Supports nullable path
      && checkPath.convert(originalPath)

    checkPath(
      path,
      originalPath,
      this._strictPathCheck
        ? throwError
        : RETURN_FALSE
    )

    return this._t(path, cache, checkUnignored, slices)
  }

  checkIgnore (path) {
    // If the path doest not end with a slash, `.ignores()` is much equivalent
    //   to `git check-ignore`
    if (!REGEX_TEST_TRAILING_SLASH.test(path)) {
      return this.test(path)
    }

    const slices = path.split(SLASH).filter(Boolean)
    slices.pop()

    if (slices.length) {
      const parent = this._t(
        slices.join(SLASH) + SLASH,
        this._testCache,
        true,
        slices
      )

      if (parent.ignored) {
        return parent
      }
    }

    return this._rules.test(path, false, MODE_CHECK_IGNORE)
  }

  _t (
    // The path to be tested
    path,

    // The cache for the result of a certain checking
    cache,

    // Whether should check if the path is unignored
    checkUnignored,

    // The path slices
    slices
  ) {
    if (path in cache) {
      return cache[path]
    }

    if (!slices) {
      // path/to/a.js
      // ['path', 'to', 'a.js']
      slices = path.split(SLASH).filter(Boolean)
    }

    slices.pop()

    // If the path has no parent directory, just test it
    if (!slices.length) {
      return cache[path] = this._rules.test(path, checkUnignored, MODE_IGNORE)
    }

    const parent = this._t(
      slices.join(SLASH) + SLASH,
      cache,
      checkUnignored,
      slices
    )

    // If the path contains a parent directory, check the parent first
    return cache[path] = parent.ignored
      // > It is not possible to re-include a file if a parent directory of
      // >   that file is excluded.
      ? parent
      : this._rules.test(path, checkUnignored, MODE_IGNORE)
  }

  ignores (path) {
    return this._test(path, this._ignoreCache, false).ignored
  }

  createFilter () {
    return path => !this.ignores(path)
  }

  filter (paths) {
    return makeArray(paths).filter(this.createFilter())
  }

  // @returns {TestResult}
  test (path) {
    return this._test(path, this._testCache, true)
  }
}

const factory = options => new Ignore(options)

const isPathValid = path =>
  checkPath(path && checkPath.convert(path), path, RETURN_FALSE)

/* istanbul ignore next */
const setupWindows = () => {
  /* eslint no-control-regex: "off" */
  const makePosix = str => /^\\\\\?\\/.test(str)
  || /["<>|\u0000-\u001F]+/u.test(str)
    ? str
    : str.replace(/\\/g, '/')

  checkPath.convert = makePosix

  // 'C:\\foo'     <- 'C:\\foo' has been converted to 'C:/'
  // 'd:\\foo'
  const REGEX_TEST_WINDOWS_PATH_ABSOLUTE = /^[a-z]:\//i
  checkPath.isNotRelative = path =>
    REGEX_TEST_WINDOWS_PATH_ABSOLUTE.test(path)
    || isNotRelative(path)
}


// Windows
// --------------------------------------------------------------
/* istanbul ignore next */
if (
  // Detect `process` so that it can run in browsers.
  typeof process !== 'undefined'
  && process.platform === 'win32'
) {
  setupWindows()
}

// COMMONJS_EXPORTS ////////////////////////////////////////////////////////////

module.exports = factory

// Although it is an anti-pattern,
//   it is still widely misused by a lot of libraries in github
// Ref: https://github.com/search?q=ignore.default%28%29&type=code
factory.default = factory

module.exports.isPathValid = isPathValid

// For testing purposes
define(module.exports, Symbol.for('setupWindows'), setupWindows)


/***/ }),

/***/ 970:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.parseArgs = parseArgs;
exports.parseMinScore = parseMinScore;
const MIN_SCORE = "--min-score";
// One dash, not two: `-h` must reach the help check, not be scored as a path.
function parseArgs(args) {
    const flags = new Set();
    const positional = [];
    let minScore;
    for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === MIN_SCORE) {
            minScore = args[++i] ?? "";
        }
        else if (a.startsWith(`${MIN_SCORE}=`)) {
            minScore = a.slice(MIN_SCORE.length + 1);
        }
        else if (a.startsWith("-")) {
            flags.add(a);
        }
        else {
            positional.push(a);
        }
    }
    return { flags, positional, minScore };
}
// Not `Number(raw)` alone: it reads an unset CI variable ("") as 0, a gate that always passes.
function parseMinScore(raw) {
    const n = /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : Number.NaN;
    return n <= 100 ? n : undefined;
}


/***/ }),

/***/ 792:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.DEFAULT_SUGGESTION_LIMIT = exports.SCORE_THRESHOLD_GOOD = exports.SCORE_THRESHOLD_MID = void 0;
exports.SCORE_THRESHOLD_MID = 60;
exports.SCORE_THRESHOLD_GOOD = 80;
exports.DEFAULT_SUGGESTION_LIMIT = 3;


/***/ }),

/***/ 264:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.bandFor = bandFor;
exports.bestModel = bestModel;
exports.formatSummary = formatSummary;
const scoring_1 = __nccwpck_require__(792);
function bandFor(overall) {
    if (overall >= scoring_1.SCORE_THRESHOLD_GOOD) {
        return "high";
    }
    if (overall >= scoring_1.SCORE_THRESHOLD_MID) {
        return "mid";
    }
    return "low";
}
function bestModel(scores) {
    return scores.slice().sort((a, b) => b.score - a.score)[0];
}
function formatSummary(score) {
    const band = bandFor(score.overall);
    const best = bestModel(score.modelScores);
    const head = `agent-friendly: ${score.overall} (${band})`;
    const tail = best ? ` · best: ${best.modelLabel} ${best.score}` : "";
    return `${head}${tail}\n`;
}


/***/ }),

/***/ 665:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.formatReport = formatReport;
const format_1 = __nccwpck_require__(264);
const terminal_1 = __nccwpck_require__(459);
const BAR_CELLS = 20;
const TEXT_WIDTH = 80;
const FIX_INDENT = " ".repeat(9);
const BAND_COLOR = { high: 32, mid: 33, low: 31 };
function wrap(text, indent) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
        if (line && indent.length + line.length + 1 + word.length > TEXT_WIDTH) {
            lines.push(indent + line);
            line = word;
        }
        else {
            line = line ? `${line} ${word}` : word;
        }
    }
    return line ? [...lines, indent + line] : lines;
}
function formatReport(score, improvements, { target, color }) {
    const paint = (code, s) => (color ? `\u001b[${code}m${s}\u001b[0m` : s);
    const bold = (s) => paint(1, s);
    const dim = (s) => paint(2, s);
    const banded = (n, s) => paint(BAND_COLOR[(0, format_1.bandFor)(n)], s);
    const best = (0, format_1.bestModel)(score.modelScores);
    const ranked = score.modelScores.slice().sort((a, b) => b.score - a.score);
    const labelWidth = Math.max(0, ...ranked.map((m) => m.modelLabel.length));
    const lines = [
        "",
        `${bold("Agent-friendliness")} of ${(0, terminal_1.plain)(target)}`,
        "",
        `  Overall   ${banded(score.overall, `${score.overall.toFixed(1)} / 100 (${(0, format_1.bandFor)(score.overall)})`)}`,
    ];
    if (best) {
        lines.push(`  Best fit  ${best.modelLabel} (${best.score.toFixed(1)})`, "", bold("Score per agent"));
    }
    for (const m of ranked) {
        const filled = Math.round((m.score / 100) * BAR_CELLS);
        const bar = banded(m.score, "█".repeat(filled)) + dim("░".repeat(BAR_CELLS - filled));
        lines.push(`  ${m.modelLabel.padEnd(labelWidth)}  ${m.score.toFixed(1).padStart(5)}  ${bar}`);
    }
    if (best && improvements.length > 0) {
        lines.push("", bold(`Top fixes for ${best.modelLabel} (points added to its score)`));
        for (const i of improvements) {
            lines.push(`  ${`+${i.scoreGain.toFixed(1)}`.padStart(5)}  ${(0, terminal_1.plain)(i.label)}`);
            lines.push(...wrap((0, terminal_1.plain)(i.suggestion), FIX_INDENT).map(dim));
        }
    }
    lines.push("", "What each check looks for: https://agentfriendlycode.com/check", "");
    return `${lines.join("\n")}\n`;
}


/***/ }),

/***/ 723:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.TYPED_LANGUAGE_DETAIL_PREFIX = exports.TESTS_SCRIPT_DETAIL = exports.TESTS_FILES_DETAIL_PREFIX = exports.TESTS_DIR_DETAIL_PREFIX = void 0;
// Detail text that lib/starter-agents-md.ts reads back to word its facts: kept in one
// place so rewording a signal can't silently change the starter AGENTS.md.
exports.TESTS_DIR_DETAIL_PREFIX = "Found /";
exports.TESTS_FILES_DETAIL_PREFIX = "Test files detected";
exports.TESTS_SCRIPT_DETAIL = "A test script in package.json, but no test files found";
exports.TYPED_LANGUAGE_DETAIL_PREFIX = "Typed language";


/***/ }),

/***/ 789:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.passFor = passFor;
exports.scoreRepo = scoreRepo;
exports.topImprovements = topImprovements;
const node_path_1 = __nccwpck_require__(760);
const scoring_1 = __nccwpck_require__(792);
const signals_1 = __nccwpck_require__(607);
const weights_1 = __nccwpck_require__(300);
/** How far a check passes for one agent: its own files where they differ from the shared ones. */
function passFor(s, modelId) {
    return s.byModel?.[modelId] ?? s.pass;
}
function scoreOneModel(profile, signals) {
    let earned = 0;
    const contributions = [];
    const weightSum = Object.values(profile.weights).reduce((a, b) => a + b, 0);
    for (const s of signals) {
        const w = profile.weights[s.id] ?? 0;
        const pass = passFor(s, profile.id);
        const contribution = pass * w;
        earned += contribution;
        contributions.push({
            weight: w,
            contribution,
            pass,
            signalId: s.id,
        });
    }
    const score = weightSum === 0 ? 0 : (earned / weightSum) * 100;
    return {
        contributions,
        modelId: profile.id,
        modelLabel: profile.label,
        score: Math.round(score * 10) / 10,
    };
}
// Some signals return absolute paths. Relativised once here so no stored or
// rendered path carries the scanner's filesystem layout.
function toRelative(repoPath, p) {
    if (!p || !(0, node_path_1.isAbsolute)(p)) {
        return p;
    }
    const rel = (0, node_path_1.relative)(repoPath, p);
    return rel.startsWith("..") ? p : rel || ".";
}
function scoreRepo(repoPath, models = weights_1.MODELS) {
    const root = (0, node_path_1.resolve)(repoPath);
    const rawSignals = (0, signals_1.runAllSignals)(root);
    const signals = rawSignals.map((s) => ({
        ...s,
        matchedPath: toRelative(root, s.matchedPath),
    }));
    const modelScores = models.map((m) => scoreOneModel(m, signals));
    const overall = modelScores.length === 0
        ? 0
        : Math.round((modelScores.reduce((a, b) => a + b.score, 0) / modelScores.length) * 10) / 10;
    return { signals, modelScores, overall };
}
function topImprovements(modelId, signals, limit = scoring_1.DEFAULT_SUGGESTION_LIMIT, models = weights_1.MODELS) {
    const profile = models.find((m) => m.id === modelId);
    if (!profile) {
        return [];
    }
    const weightSum = Object.values(profile.weights).reduce((a, b) => a + b, 0) || 1;
    return signals
        .map((s) => {
        const w = profile.weights[s.id] ?? 0;
        const scoreGain = (((1 - passFor(s, modelId)) * w) / weightSum) * 100;
        return { signalResult: s, scoreGain };
    })
        .filter((x) => x.scoreGain > 0)
        .sort((a, b) => b.scoreGain - a.scoreGain)
        .slice(0, limit)
        .map(({ signalResult, scoreGain }) => ({
        label: signalResult.label,
        signalId: signalResult.id,
        scoreGain: Math.round(scoreGain * 10) / 10,
        suggestion: signals_1.SIGNAL_BY_ID[signalResult.id]?.modelSuggestion?.[modelId] ??
            signals_1.SIGNAL_BY_ID[signalResult.id]?.improveSuggestion ??
            "",
    }));
}


/***/ }),

/***/ 605:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.agentSkills = exports.SKILL_DIRS = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
const LABEL = "Skills (.agents/skills)";
const AGENTS = { dir: ".agents/skills" };
// Per agent, the project folders its docs say it loads skills from. An agent not
// listed loads none, and its weight for this check is 0.
exports.SKILL_DIRS = {
    "claude-code": [{ dir: ".claude/skills" }],
    cursor: [".agents", ".cursor", ".claude", ".codex"].map((d) => ({ dir: `${d}/skills`, deep: true })),
    devin: [
        AGENTS,
        ...[".devin", ".github", ".claude", ".cognition", ".windsurf", ".cursor", ".codex", ".codeium", ".kiro"].map((d) => ({ dir: `${d}/skills` })),
    ],
    "gpt-5-codex": [AGENTS],
    "kimi-cli": [
        { ...AGENTS, flat: true },
        { dir: ".kimi-code/skills", flat: true },
    ],
    "gemini-cli": [AGENTS, { dir: ".gemini/skills" }],
    openhands: [{ ...AGENTS, flat: true }, { dir: ".openhands/skills" }, { dir: ".openhands/microagents", flat: true }],
    pi: [
        { ...AGENTS, deep: true },
        { dir: ".pi/skills", deep: true },
    ],
};
const DEEP = 3;
const isSkillFile = (p) => /(^|\/)skill\.md$/i.test(p);
// Presence only: the live-score path materializes the tree without skill
// contents, so judging a SKILL.md by what it says would score a clone differently.
function countSkills(repo, { dir, flat, deep }, resolve) {
    const rel = resolve(dir);
    if (!rel || (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, rel)) !== "dir")
        return null;
    let names = [];
    try {
        names = (0, node_fs_1.readdirSync)((0, node_path_1.join)(repo, rel)).sort();
    }
    catch { }
    const skills = names.flatMap((n) => {
        const nested = resolve(`${rel}/${n}/SKILL.md`);
        if (nested && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, nested)))
            return [nested];
        const own = `${rel}/${n}`;
        return flat && /(?<!^readme)\.md$/i.test(n) && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, own)) ? [own] : [];
    });
    if (deep && skills.length === 0)
        skills.push(...(0, helpers_1.walkFind)((0, node_path_1.join)(repo, rel), isSkillFile, DEEP).map((s) => `${rel}/${s}`));
    return skills.length > 0 ? { rel, first: skills[0], n: skills.length } : null;
}
// Grok Build also loads the two folders its docs name from any subdirectory.
function inSubproject(repo, resolve) {
    return (0, nearby_1.foldersNamed)(repo, [".agents/skills", ".cursor/skills"]).some((dir) => countSkills(repo, { dir, deep: true }, resolve));
}
exports.agentSkills = {
    label: LABEL,
    id: "agent_skills",
    description: "Task-specific instructions in `.agents/skills/<name>/SKILL.md`, which agents load when a task matches.",
    improveSuggestion: "Add `.agents/skills/<name>/SKILL.md` for the workflows an agent repeats here (running one test, cutting a release, adding a migration), each with a `name` and `description` in its frontmatter.",
    modelSuggestion: {
        "claude-code": "Add `.claude/skills/<name>/SKILL.md` for the workflows an agent repeats here (running one test, cutting a release, adding a migration): Claude Code doesn't read `.agents/skills/`.",
    },
    // The shared result is `.agents/skills`, the folder most agents read; each agent
    // is scored on the folders its own docs name.
    check: (repo) => {
        const resolve = (0, helpers_1.createResolver)(repo);
        const found = new Map();
        const has = (d) => {
            const rel = resolve(d.dir);
            if (!rel || (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, rel)) !== "dir")
                return false;
            // By real path: repos link one agent's skills folder to another's.
            const key = `${node_fs_1.realpathSync.native((0, node_path_1.join)(repo, rel))}${d.flat ? " flat" : ""}${d.deep ? " deep" : ""}`;
            if (!found.has(key))
                found.set(key, countSkills(repo, d, resolve) !== null);
            return found.get(key) === true;
        };
        const shared = countSkills(repo, AGENTS, resolve);
        const pass = shared ? 1 : 0;
        const byModel = {};
        for (const [id, dirs] of Object.entries(exports.SKILL_DIRS)) {
            const own = dirs.some(has) || (id === "cursor" && inSubproject(repo, resolve)) ? 1 : 0;
            if (own !== pass)
                byModel[id] = own;
        }
        const extra = Object.keys(byModel).length > 0 ? { byModel } : {};
        if (!shared) {
            return { pass: 0, label: LABEL, id: "agent_skills", detail: "No .agents/skills/<name>/SKILL.md", ...extra };
        }
        return {
            pass: 1,
            label: LABEL,
            id: "agent_skills",
            matchedPath: shared.first,
            detail: `${shared.n} skill${shared.n === 1 ? "" : "s"} in ${shared.rel}/`,
            ...extra,
        };
    },
};


/***/ }),

/***/ 299:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.agentsMd = void 0;
const node_path_1 = __nccwpck_require__(760);
const gemini_md_1 = __nccwpck_require__(340);
const helpers_1 = __nccwpck_require__(742);
// Only Claude Code reads the `.claude/` names, so a root file wins over them.
const CANDIDATES = ["AGENTS.md", "CLAUDE.md", "AGENT.md", ".claude/CLAUDE.md", ".claude/AGENTS.md"];
const LABEL = "AGENTS.md / CLAUDE.md";
// Agents whose docs name only these files; the rest are scored on the shared list.
// AGENTS.override.md replaces AGENTS.md for Codex.
const OWN_FILES = {
    "gpt-5-codex": ["AGENTS.override.md", "AGENTS.md"],
    "kimi-cli": ["AGENTS.md", ".kimi-code/AGENTS.md"],
    "gemini-cli": ["AGENTS.md"],
};
// Pi stops at the first file that exists, so an empty one hides the next.
const PI_FILES = ["AGENTS.override.md", "AGENTS.md", "CLAUDE.md"];
// Claude Code reads AGENTS.md only when there is no CLAUDE.md, or through a CLAUDE.md
// import: a CLAUDE.md that just links to AGENTS.md leaves it unread.
const CLAUDE_FILES = ["CLAUDE.md", ".claude/CLAUDE.md"];
// Anywhere in a line, unlike Gemini CLI's. Bounded, since a long run of backticks
// would otherwise backtrack quadratically.
const CLAUDE_IMPORT = /(?:^|\s)@(\S+)/g;
const CODE_SPAN = /(`{1,8})[^`]*\1/g;
// An empty stub must not hide a full file after it.
function firstWithContent(repo, candidates) {
    let matched = null;
    let len = 0;
    for (const c of candidates) {
        const hit = (0, helpers_1.firstFile)(repo, [c]);
        if (!hit)
            continue;
        const n = (0, helpers_1.readSafe)(hit, repo).trim().length;
        if (!matched || n > 0) {
            matched = hit;
            len = n;
        }
        if (n > 0)
            break;
    }
    return { matched, len };
}
function piReads(repo) {
    const matched = (0, helpers_1.firstFile)(repo, PI_FILES);
    return { matched, len: matched ? (0, helpers_1.readSafe)(matched, repo).trim().length : 0 };
}
/** Length of a file plus what it imports. Claude Code resolves an import from the importing file's folder. */
function claudeLength(repo, rel, seen) {
    const text = (0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo).trim();
    const lines = text.split("\n");
    const ends = (0, gemini_md_1.fenceEnds)(lines);
    let len = text.length;
    for (let i = 0; i < lines.length; i++) {
        if (ends[i] >= 0) {
            i = ends[i];
            continue;
        }
        for (const [, path] of lines[i].replace(CODE_SPAN, "`").matchAll(CLAUDE_IMPORT)) {
            if (path.startsWith("/"))
                continue;
            const target = node_path_1.posix.join(node_path_1.posix.dirname(rel), path).toLowerCase();
            // Only these: the live-score path fetches no other file's content.
            if (seen.has(target) || !CANDIDATES.some((c) => c.toLowerCase() === target))
                continue;
            seen.add(target);
            const hit = (0, helpers_1.resolveRelative)(repo, target);
            if (hit && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, hit)))
                len += claudeLength(repo, hit, seen) - path.length - 1;
        }
    }
    return len;
}
function claudeReads(repo) {
    const files = CLAUDE_FILES.flatMap((c) => {
        const rel = (0, helpers_1.resolveRelative)(repo, c);
        return rel && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel)) ? [rel] : [];
    });
    if (files.length === 0)
        return firstWithContent(repo, ["AGENTS.md", ".claude/AGENTS.md"]);
    const seen = new Set(files.map((f) => f.toLowerCase()));
    const len = files.reduce((n, f) => n + claudeLength(repo, f, seen), 0);
    return { matched: (0, node_path_1.join)(repo, files[0]), len };
}
function grade({ matched, len }) {
    if (!matched)
        return { pass: 0, detail: "No agent instructions file found" };
    if (len === 0)
        return { pass: 0.2, matchedPath: matched, detail: "File exists but empty" };
    if (len < 200)
        return { pass: 0.5, matchedPath: matched, detail: `File exists (${(0, helpers_1.characters)(len)}) — thin` };
    if (len < 800)
        return { pass: 0.8, matchedPath: matched, detail: `File exists (${(0, helpers_1.characters)(len)})` };
    return { pass: 1, matchedPath: matched, detail: `Substantive (${(0, helpers_1.characters)(len)})` };
}
exports.agentsMd = {
    label: LABEL,
    id: "agents_md",
    description: "An instructions file for agents, with real content.",
    improveSuggestion: "Add an AGENTS.md covering project goals, layout, setup commands, and conventions. Aim for 800+ chars of real guidance (not boilerplate).",
    modelSuggestion: {
        "claude-code": "Put the instructions in CLAUDE.md, or add an `@AGENTS.md` line to it: Claude Code reads only CLAUDE.md when both exist. Aim for 800+ chars of real guidance.",
    },
    check: (repo) => {
        const shared = grade(firstWithContent(repo, CANDIDATES));
        const byModel = {};
        const own = [
            ...Object.entries(OWN_FILES).map(([id, files]) => [id, firstWithContent(repo, files)]),
            ["claude-code", claudeReads(repo)],
            ["pi", piReads(repo)],
        ];
        for (const [id, found] of own) {
            const pass = grade(found).pass;
            if (pass !== shared.pass)
                byModel[id] = pass;
        }
        return {
            ...shared,
            label: LABEL,
            id: "agents_md",
            ...(Object.keys(byModel).length > 0 ? { byModel } : {}),
        };
    },
};


/***/ }),

/***/ 585:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.aiderConf = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const LABEL = ".aider.conf.yml";
// Aider looks for this one spelling only; a `.yaml` file loads just through `--config`.
const REL = ".aider.conf.yml";
// Settings that change what Aider runs or reads; a model choice, `auto-test: false` or `read: []` changes neither.
// A value on the line, a non-empty flow list, or a block list (Aider's own sample config uses one for lint-cmd).
const USEFUL = [
    /^(?:test-cmd|lint-cmd|read)[ \t]*:[ \t]*(?:[^\s#[]|\[[ \t]*[^\s\]]|\r?\n[ \t]+-[ \t]*\S)/m,
    /^auto-test[ \t]*:[ \t]*true\b/im,
];
exports.aiderConf = {
    label: LABEL,
    id: "aider_conf",
    description: "`.aider.conf.yml`: Aider's repo config — test and lint commands, and the files it reads.",
    improveSuggestion: "Add a `.aider.conf.yml` at the repo root with `test-cmd`, `lint-cmd` and `auto-test: true`, and list AGENTS.md under `read:`.",
    check: (repo) => {
        const rel = (0, helpers_1.resolveRelative)(repo, REL);
        if (!rel || !(0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel))) {
            return {
                pass: 0,
                label: LABEL,
                id: "aider_conf",
                detail: "No .aider.conf.yml at repo root",
            };
        }
        const text = (0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo);
        if (text.trim().length === 0) {
            return {
                pass: 0.2,
                label: LABEL,
                matchedPath: rel,
                id: "aider_conf",
                detail: "Empty .aider.conf.yml",
            };
        }
        if (!USEFUL.some((re) => re.test(text))) {
            return {
                pass: 0.5,
                label: LABEL,
                matchedPath: rel,
                id: "aider_conf",
                detail: "Aider config sets no test-cmd, lint-cmd, auto-test or read",
            };
        }
        return {
            pass: 1,
            label: LABEL,
            matchedPath: rel,
            id: "aider_conf",
            detail: "Aider config sets test-cmd, lint-cmd, auto-test or read",
        };
    },
};


/***/ }),

/***/ 543:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.ci = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const OTHER_CI = [
    ".gitlab-ci.yml",
    "bitbucket-pipelines.yml",
    ".circleci/config.yml",
    "azure-pipelines.yml",
    "azure-pipelines.yaml",
    ".travis.yml",
    "Jenkinsfile",
    ".buildkite/pipeline.yml",
    ".buildkite/pipeline.yaml",
    ".buildkite/pipeline.json",
    "buildkite.yml",
    "buildkite.yaml",
    "buildkite.json",
    "buildkite/pipeline.yml",
    "buildkite/pipeline.yaml",
    "buildkite/pipeline.json",
    ".woodpecker.yml",
    ".woodpecker.yaml",
    "appveyor.yml",
    ".appveyor.yml",
    ".cirrus.yml",
    ".cirrus.star",
    ".drone.yml",
    ".semaphore/semaphore.yml",
    "cloudbuild.yaml",
    "cloudbuild.yml",
    "buildspec.yml",
    "bitrise.yml",
    "codemagic.yaml",
    ".build.yml",
    ".zuul.yaml",
    "zuul.yaml",
    ".onedev-buildspec.yml",
    ".teamcity/settings.kts",
];
// Systems that read every YAML file in a folder; an empty or README-only folder runs nothing.
const CI_DIRS = [".woodpecker", ".forgejo/workflows", ".gitea/workflows", ".builds", ".zuul.d", "zuul.d", ".tekton"];
function yamlFiles(repo, rel) {
    const abs = (0, node_path_1.join)(repo, rel);
    if ((0, helpers_1.entryKind)(repo, abs) !== "dir") {
        return [];
    }
    try {
        return (0, node_fs_1.readdirSync)(abs).filter((f) => /\.ya?ml$/i.test(f) && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(abs, f)));
    }
    catch {
        return [];
    }
}
exports.ci = {
    id: "ci",
    label: "CI configuration",
    description: "A CI pipeline the agent can read and run locally.",
    improveSuggestion: "Add a CI workflow (e.g. .github/workflows/ci.yml or .gitlab-ci.yml) that runs tests + linter on every PR.",
    check: (repo) => {
        const ghWf = (0, helpers_1.resolveRelative)(repo, ".github/workflows");
        const workflows = ghWf ? yamlFiles(repo, ghWf) : [];
        if (ghWf && workflows.length > 0) {
            return {
                pass: 1,
                id: "ci",
                matchedPath: ghWf,
                label: "CI configuration",
                detail: `${workflows.length} GitHub Actions workflow${workflows.length === 1 ? "" : "s"}`,
            };
        }
        const m = (0, helpers_1.firstFile)(repo, OTHER_CI) ??
            CI_DIRS.map((d) => (0, helpers_1.resolveRelative)(repo, d)).find((rel) => rel && yamlFiles(repo, rel).length > 0) ??
            null;
        if (m) {
            return {
                id: "ci",
                pass: 0.9,
                matchedPath: m,
                label: "CI configuration",
                detail: "CI config present",
            };
        }
        return {
            pass: 0,
            id: "ci",
            label: "CI configuration",
            detail: "No CI config found",
        };
    },
};


/***/ }),

/***/ 259:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.contributing = void 0;
const helpers_1 = __nccwpck_require__(742);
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
exports.contributing = {
    id: "contributing",
    label: "CONTRIBUTING guide",
    description: "A contribution workflow the agent can follow.",
    improveSuggestion: "Add CONTRIBUTING.md describing branch naming, commit style, test commands, and the PR process.",
    check: (repo) => {
        const m = (0, helpers_1.firstFile)(repo, CANDIDATES);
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


/***/ }),

/***/ 567:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.cursorRules = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
const LABEL = "Cursor rules (.cursor/rules)";
// Grok Build's desktop app reads `.mdc` (not `.md`) in `.cursor/rules/`, its
// subfolders, and any subdirectory's `.cursor/rules/` (Cursor CLI changelog).
const SUBFOLDER_DEPTH = 3;
function list(repo, rel) {
    try {
        // Sorted: readdir order is filesystem-dependent, and the first hit becomes matchedPath.
        return (0, node_fs_1.readdirSync)((0, node_path_1.join)(repo, rel)).sort();
    }
    catch {
        return [];
    }
}
function mdcFiles(repo, rel, depth, out) {
    for (const e of list(repo, rel)) {
        const child = `${rel}/${e}`;
        const kind = (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, child));
        if (kind === "dir") {
            if (depth < SUBFOLDER_DEPTH && (0, helpers_1.isRealDir)((0, node_path_1.join)(repo, child)))
                mdcFiles(repo, child, depth + 1, out);
        }
        else if (e.toLowerCase().endsWith(".mdc") && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, child))) {
            out.push(child);
        }
    }
}
exports.cursorRules = {
    label: LABEL,
    id: "cursor_rules",
    description: "Grok Build's project rules: `.cursor/rules/*.mdc`, or the legacy `.cursorrules`.",
    improveSuggestion: "Add `.cursor/rules/*.mdc` files describing how Grok Build should work in this repo (architecture, conventions, naming). Its docs call the single `.cursorrules` file legacy and say it will be deprecated.",
    check: (repo) => {
        const dirs = (0, nearby_1.foldersNamed)(repo, [".cursor/rules"]);
        const mdc = [];
        for (const d of dirs)
            mdcFiles(repo, d, 0, mdc);
        if (mdc.length > 0) {
            const onlyRoot = mdc.every((p) => p.toLowerCase().startsWith(".cursor/rules/"));
            return {
                pass: 1,
                label: LABEL,
                id: "cursor_rules",
                matchedPath: mdc[0],
                detail: `${mdc.length} .mdc file${mdc.length === 1 ? "" : "s"} in ${onlyRoot ? ".cursor/rules/" : ".cursor/rules/ folders"}`,
            };
        }
        const legacy = (0, helpers_1.resolveRelative)(repo, ".cursorrules");
        if (legacy && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, legacy))) {
            return {
                pass: 0.5,
                label: LABEL,
                id: "cursor_rules",
                matchedPath: legacy,
                detail: "Only the legacy .cursorrules — Grok Build's docs say it will be deprecated",
            };
        }
        return {
            pass: 0,
            label: LABEL,
            id: "cursor_rules",
            detail: "No .cursor/rules/*.mdc or .cursorrules",
        };
    },
};


/***/ }),

/***/ 119:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.depsManifest = exports.CONDA = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
const CANDIDATES = [
    // JavaScript / TypeScript
    "package.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "deno.json",
    "deno.jsonc",
    // Python
    "pyproject.toml",
    "requirements.txt",
    "Pipfile",
    "poetry.lock",
    "setup.py",
    "pixi.toml",
    // Rust, Go, Ruby, PHP, Dart
    "Cargo.toml",
    "go.mod",
    "Gemfile",
    "composer.json",
    "pubspec.yaml",
    // JVM
    "build.gradle",
    "build.gradle.kts",
    "settings.gradle",
    "settings.gradle.kts",
    "gradle/libs.versions.toml",
    "pom.xml",
    "build.sbt",
    "build.sc",
    "build.mill",
    "ivy.xml",
    "deps.edn",
    "project.clj",
    "bb.edn",
    // .NET
    "Directory.Packages.props",
    "packages.config",
    "paket.dependencies",
    // BEAM, Swift, functional and systems languages
    "mix.exs",
    "rebar.config",
    "gleam.toml",
    "Package.swift",
    "Podfile",
    "Cartfile",
    "stack.yaml",
    "package.yaml",
    "cabal.project",
    "dune-project",
    "shard.yml",
    "build.zig",
    "build.zig.zon",
    "elm.json",
    "spago.yaml",
    "v.mod",
    "dub.json",
    "dub.sdl",
    "fpm.toml",
    "alire.toml",
    // Julia, R, Perl
    "Project.toml",
    "DESCRIPTION",
    "renv.lock",
    "cpanfile",
    "Makefile.PL",
    "dist.ini",
    // C / C++
    "CMakeLists.txt",
    "meson.build",
    "conanfile.txt",
    "conanfile.py",
    "vcpkg.json",
    "xmake.lua",
    "MODULE.bazel",
    "WORKSPACE",
    "WORKSPACE.bazel",
];
const PATTERNS = [
    /\.(csproj|fsproj|vbproj|vcxproj|sln|slnx|proj)$/i,
    /\.cabal$/i,
    /\.nimble$/i,
    /\.gemspec$/i,
    /\.opam$/i,
    /\.rockspec$/i,
];
// `environment.yml` also names Ansible vars and app settings; conda's has a dependencies list.
exports.CONDA = ["environment.yml", "environment.yaml"];
const CONDA_RE = /^dependencies:/m;
const isConda = (rel) => exports.CONDA.includes(rel.slice(rel.lastIndexOf("/") + 1).toLowerCase());
exports.depsManifest = {
    id: "deps_manifest",
    label: "Dependency manifest",
    description: "A dependency manifest, so the agent can reproduce the environment.",
    improveSuggestion: "Commit a proper manifest (package.json, pyproject.toml, Cargo.toml, go.mod, etc.) plus a lockfile.",
    check: (repo) => {
        const m = (0, nearby_1.findNear)(repo, {
            names: [...CANDIDATES, ...exports.CONDA],
            patterns: PATTERNS,
            accept: (rel) => !isConda(rel) || CONDA_RE.test((0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo)),
        }) ?? (0, nearby_1.findInWorkspaces)(repo, { names: CANDIDATES, patterns: PATTERNS });
        if (m) {
            return {
                pass: 1,
                matchedPath: m,
                id: "deps_manifest",
                detail: "Manifest present",
                label: "Dependency manifest",
            };
        }
        return {
            pass: 0,
            id: "deps_manifest",
            label: "Dependency manifest",
            detail: "No dependency manifest found",
        };
    },
};


/***/ }),

/***/ 50:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.devEnv = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
// Each inner list is one tool, counted once however many of its files are present:
// Taskfile.yml beside its Taskfile.dist.yml override is still one Taskfile, and
// flake.nix beside shell.nix is still one Nix setup.
const ARTIFACTS = [
    ["Makefile", "GNUmakefile", "BSDmakefile"],
    [".devcontainer/devcontainer.json", ".devcontainer.json"],
    ["flake.nix", "shell.nix", "default.nix"],
    ["devenv.nix"],
    ["devbox.json"],
    ["Dockerfile", "Containerfile"],
    ["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"],
    ["justfile", ".justfile"],
    ["Taskfile.yml", "Taskfile.yaml", "Taskfile.dist.yml", "Taskfile.dist.yaml"],
    ["Rakefile", "Rakefile.rb"],
    ["Earthfile"],
    ["Makefile.toml"],
    ["Vagrantfile"],
    ["Brewfile"],
    [".gitpod.yml"],
    ["tox.ini"],
    ["noxfile.py"],
    ["pixi.toml"],
    ["mise.toml", ".mise.toml", ".config/mise.toml", ".tool-versions"],
    ["mvnw"],
    ["gradlew"],
    ["bin/setup"],
    ["script/bootstrap", "script/setup"],
    [".devin/blueprint.yaml"],
    [".cursor/environment.json"],
    [".github/workflows/copilot-setup-steps.yml"],
];
// The language's own tool fetches dependencies and builds in one command (`cargo
// build`, `go build`, `dotnet build`, `swift build`), so the manifest is the setup.
const TOOLCHAIN_FILES = [
    "Cargo.toml",
    "go.mod",
    "Package.swift",
    "pubspec.yaml",
    "build.zig",
    "gleam.toml",
    "deno.json",
    "deno.jsonc",
    "stack.yaml",
    "cabal.project",
    "shard.yml",
    "rebar.config",
    "elm.json",
    "spago.yaml",
    "dub.json",
    "dub.sdl",
    "fpm.toml",
    "alire.toml",
    "build.sbt",
    "MODULE.bazel",
    "uv.lock",
    "poetry.lock",
    "pdm.lock",
];
const TOOLCHAIN_PATTERNS = /\.(sln|slnx|csproj|fsproj|vbproj|cabal|nimble)$/i;
// `mix compile` does not fetch deps; a `setup` alias is the one-command path.
const MIX_SETUP_RE = /\bsetup:\s*\[/;
function nestedDevcontainer(repo, resolve) {
    const dir = resolve(".devcontainer");
    if (!dir || (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, dir)) !== "dir") {
        return null;
    }
    let subs = [];
    try {
        subs = (0, node_fs_1.readdirSync)((0, node_path_1.join)(repo, dir)).sort();
    }
    catch {
        return null;
    }
    // The devcontainer spec's third location: one folder per config, for repos with several.
    for (const sub of subs) {
        const rel = resolve(`${dir}/${sub}/devcontainer.json`);
        if (rel && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel))) {
            return rel;
        }
    }
    return null;
}
function toolchain(repo, resolve) {
    for (const f of TOOLCHAIN_FILES) {
        const rel = resolve(f);
        if (rel && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel))) {
            return rel;
        }
    }
    try {
        const hit = (0, node_fs_1.readdirSync)(repo)
            .sort()
            .find((e) => TOOLCHAIN_PATTERNS.test(e) && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, e)));
        if (hit) {
            return hit;
        }
    }
    catch { }
    const mix = resolve("mix.exs");
    return mix && MIX_SETUP_RE.test((0, helpers_1.readSafe)((0, node_path_1.join)(repo, mix), repo)) ? mix : null;
}
exports.devEnv = {
    id: "dev_env",
    label: "Reproducible dev env",
    description: "One-command setup the agent can run: Makefile, devcontainer, Nix or Docker.",
    improveSuggestion: "Add a Makefile or devcontainer or Dockerfile so the agent can set up the project in one command.",
    check: (repo) => {
        const resolve = (0, helpers_1.createResolver)(repo);
        const matches = [];
        for (const group of ARTIFACTS) {
            for (const f of group) {
                const rel = resolve(f);
                if (rel && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel))) {
                    matches.push(rel);
                    break;
                }
            }
        }
        if (!matches.some((m) => m.toLowerCase().endsWith("devcontainer.json"))) {
            const nested = nestedDevcontainer(repo, resolve);
            if (nested)
                matches.push(nested);
        }
        const tool = toolchain(repo, resolve);
        if (tool)
            matches.push(tool);
        if (matches.length >= 2) {
            return {
                pass: 1,
                id: "dev_env",
                matchedPath: matches[0],
                label: "Reproducible dev env",
                detail: `${matches.length} env artifacts (${matches.slice(0, 2).join(", ")})`,
            };
        }
        if (matches.length === 1) {
            return {
                pass: 0.7,
                id: "dev_env",
                matchedPath: matches[0],
                detail: `Has ${matches[0]}`,
                label: "Reproducible dev env",
            };
        }
        const pkg = resolve("package.json");
        if (pkg) {
            try {
                const scripts = JSON.parse((0, helpers_1.readSafe)((0, node_path_1.join)(repo, pkg), repo))?.scripts;
                // Object.keys on a string or array counts its characters or items, not scripts.
                const n = scripts && typeof scripts === "object" && !Array.isArray(scripts) ? Object.keys(scripts).length : 0;
                if (n >= 3) {
                    return {
                        pass: 0.6,
                        id: "dev_env",
                        matchedPath: pkg,
                        label: "Reproducible dev env",
                        detail: `package.json has ${n} scripts`,
                    };
                }
            }
            catch { }
        }
        return {
            pass: 0,
            id: "dev_env",
            label: "Reproducible dev env",
            detail: "No Makefile / devcontainer / Docker / equivalent found",
        };
    },
};


/***/ }),

/***/ 340:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.geminiMd = void 0;
exports.fenceEnds = fenceEnds;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const LABEL = "GEMINI.md";
// Gemini CLI inlines `@file.md` imports. Only these are followed: the live-score
// path fetches no other file's content, so any other would break parity.
const IMPORTABLE = ["AGENTS.md", "CLAUDE.md", "AGENT.md"];
// Gemini CLI and Claude Code skip imports in code blocks. A fence opens on a ``` or ~~~ line
// and closes on the next bare one; an opener that never closes is ignored.
// Line by line, not one regex: a lazy fence pattern rescans the rest of the
// file from every unclosed opener, which a hostile file turns into minutes.
const FENCE_OPEN = /^[ \t]*(?:```|~~~)/;
const FENCE_CLOSE = /^[ \t]*(?:```|~~~)[ \t]*\r?$/;
const IMPORT = /^[ \t]*@(?:\.\/)?([^\s/]+\.md)[ \t]*\r?$/i;
// Repeated imports could otherwise grow the text without bound.
const MAX_EXPANDED = 4 * helpers_1.MAX_READ_BYTES;
/** For each line, the last line of the code block it opens, or -1. */
function fenceEnds(lines) {
    // nextClose[i]: the first bare fence line at or after i, so each lookup is O(1).
    const nextClose = new Array(lines.length + 1).fill(-1);
    for (let i = lines.length - 1; i >= 0; i--) {
        nextClose[i] = FENCE_CLOSE.test(lines[i]) ? i : nextClose[i + 1];
    }
    return lines.map((line, i) => (FENCE_OPEN.test(line) ? nextClose[i + 1] : -1));
}
function withImports(repo, text) {
    const lines = text.split("\n");
    const ends = fenceEnds(lines);
    const imported = new Map();
    const out = [];
    let size = 0;
    const push = (s) => {
        if (size <= MAX_EXPANDED)
            out.push(s);
        size += s.length + 1;
    };
    for (let i = 0; i < lines.length; i++) {
        const close = ends[i];
        if (close >= 0) {
            for (let j = i; j <= close; j++)
                push(lines[j]);
            i = close;
            continue;
        }
        const name = IMPORT.exec(lines[i])?.[1];
        if (!name || !IMPORTABLE.some((f) => f.toLowerCase() === name.toLowerCase())) {
            push(lines[i]);
            continue;
        }
        const key = name.toLowerCase();
        if (!imported.has(key)) {
            const rel = (0, helpers_1.resolveRelative)(repo, name);
            imported.set(key, rel && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel)) ? (0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo) : null);
        }
        push(imported.get(key) ?? lines[i]);
    }
    return out.join("\n");
}
exports.geminiMd = {
    label: LABEL,
    id: "gemini_md",
    description: "Gemini CLI's instructions file, sent with every prompt.",
    improveSuggestion: "Add a GEMINI.md at the repo root covering project goals, layout, setup commands, and conventions. Aim for 800+ chars of real guidance (not boilerplate).",
    check: (repo) => {
        const matched = (0, helpers_1.resolveRelative)(repo, "GEMINI.md");
        if (!matched || !(0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, matched))) {
            return {
                pass: 0,
                label: LABEL,
                id: "gemini_md",
                detail: "No GEMINI.md at repo root",
            };
        }
        const len = withImports(repo, (0, helpers_1.readSafe)((0, node_path_1.join)(repo, matched), repo)).trim().length;
        if (len === 0) {
            return {
                pass: 0.2,
                label: LABEL,
                id: "gemini_md",
                matchedPath: matched,
                detail: "GEMINI.md exists but empty",
            };
        }
        if (len < 200) {
            return {
                pass: 0.5,
                label: LABEL,
                id: "gemini_md",
                matchedPath: matched,
                detail: `GEMINI.md exists (${(0, helpers_1.characters)(len)}) — thin`,
            };
        }
        if (len < 800) {
            return {
                pass: 0.8,
                label: LABEL,
                id: "gemini_md",
                matchedPath: matched,
                detail: `GEMINI.md exists (${(0, helpers_1.characters)(len)})`,
            };
        }
        return {
            pass: 1,
            label: LABEL,
            id: "gemini_md",
            matchedPath: matched,
            detail: `Substantive GEMINI.md (${(0, helpers_1.characters)(len)})`,
        };
    },
};


/***/ }),

/***/ 742:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.MAX_READ_BYTES = void 0;
exports.characters = characters;
exports.entryKind = entryKind;
exports.isRealDir = isRealDir;
exports.createResolver = createResolver;
exports.resolveRelative = resolveRelative;
exports.firstExisting = firstExisting;
exports.isFileEntry = isFileEntry;
exports.firstFile = firstFile;
exports.readSafe = readSafe;
exports.walkFind = walkFind;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
/** The site parses this count back out of stored details (fileLength), so keep the shape. */
function characters(n) {
    return `${n.toLocaleString("en-US")} characters`;
}
// The scored tree is untrusted — a PR branch, a live-scored repo — so its links
// are never followed out of it, and no read is unbounded: a README linked to
// /dev/zero, /etc/passwd or a CI runner's /proc would otherwise be read.
exports.MAX_READ_BYTES = 1024 * 1024;
const inside = (root, p) => p.startsWith(root + node_path_1.sep);
function entryKind(repo, abs) {
    try {
        const own = (0, node_fs_1.lstatSync)(abs);
        if (!own.isSymbolicLink()) {
            return own.isDirectory() ? "dir" : own.isFile() ? "file" : null;
        }
        // Lexical first, as the materializer decides: a dangling link that points out
        // must read the same on a clone as its placeholder does on the live path.
        if (!inside((0, node_path_1.resolve)(repo), (0, node_path_1.resolve)((0, node_path_1.dirname)(abs), (0, node_fs_1.readlinkSync)(abs)))) {
            return "escaped";
        }
        // .native asks the OS: the JS version resolves `..` after a link textually,
        // so a chain like `t -> ..` plus `s -> t/../../x` passes it while the read escapes.
        const real = node_fs_1.realpathSync.native(abs);
        if (!inside(node_fs_1.realpathSync.native(repo), real)) {
            return "escaped";
        }
        const target = (0, node_fs_1.statSync)(real);
        return target.isDirectory() ? "dir" : target.isFile() ? "file" : null;
    }
    catch {
        // Dangling, or unreadable.
        return null;
    }
}
// Walks descend only into real folders: `l -> .` at every level multiplies a walk by its fan-out.
function isRealDir(abs) {
    try {
        return (0, node_fs_1.lstatSync)(abs).isDirectory();
    }
    catch {
        return false;
    }
}
function indexDir(dir, cache) {
    const cached = cache.get(dir);
    if (cached !== undefined) {
        return cached;
    }
    let index = null;
    try {
        // By real path too: a thousand links to one big folder would list it a thousand times.
        const real = node_fs_1.realpathSync.native(dir);
        const listed = cache.get(real);
        if (listed) {
            cache.set(dir, listed);
            return listed;
        }
        const entries = (0, node_fs_1.readdirSync)(dir);
        const lower = new Map();
        // Sorted so that when both README.md and readme.md exist, the pick is
        // stable across runs instead of following readdir order.
        for (const e of [...entries].sort()) {
            const key = e.toLowerCase();
            if (!lower.has(key)) {
                lower.set(key, e);
            }
        }
        index = { lower, exact: new Set(entries) };
        cache.set(real, index);
    }
    catch { }
    cache.set(dir, index);
    return index;
}
function resolveWith(repo, rel, cache) {
    const parts = [];
    let current = repo;
    for (const segment of rel.split("/")) {
        if (!segment) {
            return null;
        }
        if (current !== repo && entryKind(repo, current) !== "dir") {
            return null;
        }
        const index = indexDir(current, cache);
        if (!index) {
            return null;
        }
        // Exact spelling wins so it is never shadowed by a differently-cased sibling.
        const actual = index.exact.has(segment) ? segment : index.lower.get(segment.toLowerCase());
        if (!actual) {
            return null;
        }
        parts.push(actual);
        current = (0, node_path_1.join)(current, actual);
    }
    return parts.join("/");
}
// One directory listing per folder across many lookups: a fresh cache per call
// re-reads the same folder once per candidate, quadratic on a wide tree.
function createResolver(repo) {
    const cache = new Map();
    return (rel) => resolveWith(repo, rel, cache);
}
// Returns the path as spelled on disk, not as spelled in the candidate list —
// callers surface it as `matchedPath`, so it has to be the real name.
function resolveRelative(repo, rel) {
    return resolveWith(repo, rel, new Map());
}
// Absolute, unlike the resolve* helpers above: callers feed the result straight
// to readSafe, and scorer.ts relativises it before it is stored or rendered.
function firstExisting(repo, candidates) {
    // One directory listing serves every candidate rooted in the same place.
    const cache = new Map();
    for (const c of candidates) {
        const hit = resolveWith(repo, c, cache);
        if (hit) {
            return (0, node_path_1.join)(repo, hit);
        }
    }
    return null;
}
// A name match alone would take a directory called `x.yml` for a workflow file.
// "escaped" counts because on the live path it is a placeholder file.
function isFileEntry(repo, abs) {
    const kind = entryKind(repo, abs);
    return kind === "file" || kind === "escaped";
}
function firstFile(repo, candidates) {
    const cache = new Map();
    for (const c of candidates) {
        const hit = resolveWith(repo, c, cache);
        if (hit && isFileEntry(repo, (0, node_path_1.join)(repo, hit))) {
            return (0, node_path_1.join)(repo, hit);
        }
    }
    return null;
}
// Truncated rather than refused past the cap, so a long README keeps its score.
// Without `repo` there is no root to hold links to; pass it wherever one exists.
function readSafe(p, repo) {
    try {
        if (repo ? entryKind(repo, p) !== "file" : !(0, node_fs_1.statSync)(p).isFile()) {
            return "";
        }
        const fd = (0, node_fs_1.openSync)(p, "r");
        try {
            const buf = Buffer.alloc(Math.min((0, node_fs_1.fstatSync)(fd).size, exports.MAX_READ_BYTES));
            let n = 0;
            while (n < buf.length) {
                const got = (0, node_fs_1.readSync)(fd, buf, n, buf.length - n, n);
                if (got === 0) {
                    break;
                }
                n += got;
            }
            return buf.toString("utf8", 0, n);
        }
        finally {
            (0, node_fs_1.closeSync)(fd);
        }
    }
    catch {
        return "";
    }
}
function walkFind(root, match, maxDepth = 3, maxHits = 1) {
    const hits = [];
    const visit = (dir, depth, rel) => {
        if (hits.length >= maxHits || depth > maxDepth) {
            return;
        }
        let entries = [];
        try {
            // readdir order is filesystem-dependent, and the first hit becomes matchedPath.
            entries = (0, node_fs_1.readdirSync)(dir).sort();
        }
        catch {
            return;
        }
        for (const e of entries) {
            if (e === "node_modules" || e === ".git" || e === "vendor" || e === "target") {
                continue;
            }
            const abs = (0, node_path_1.join)(dir, e);
            const relNext = rel ? `${rel}/${e}` : e;
            const kind = entryKind(root, abs);
            if (!kind) {
                continue;
            }
            if (kind === "dir") {
                if (isRealDir(abs))
                    visit(abs, depth + 1, relNext);
            }
            else if (match(relNext)) {
                hits.push(relNext);
                if (hits.length >= maxHits) {
                    return;
                }
            }
        }
    };
    visit(root, 0, "");
    return hits;
}


/***/ }),

/***/ 607:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.SIGNAL_BY_ID = exports.SIGNALS = void 0;
exports.runAllSignals = runAllSignals;
const agent_skills_1 = __nccwpck_require__(605);
const agents_md_1 = __nccwpck_require__(299);
const aider_conf_1 = __nccwpck_require__(585);
const ci_1 = __nccwpck_require__(543);
const contributing_1 = __nccwpck_require__(259);
const cursor_rules_1 = __nccwpck_require__(567);
const deps_manifest_1 = __nccwpck_require__(119);
const dev_env_1 = __nccwpck_require__(50);
const gemini_md_1 = __nccwpck_require__(340);
const license_1 = __nccwpck_require__(324);
const linter_1 = __nccwpck_require__(809);
const openhands_setup_1 = __nccwpck_require__(213);
const pre_commit_1 = __nccwpck_require__(406);
const readme_1 = __nccwpck_require__(601);
const size_1 = __nccwpck_require__(746);
const tests_1 = __nccwpck_require__(218);
const type_config_1 = __nccwpck_require__(158);
exports.SIGNALS = [
    agents_md_1.agentsMd,
    cursor_rules_1.cursorRules,
    gemini_md_1.geminiMd,
    openhands_setup_1.openhandsSetup,
    aider_conf_1.aiderConf,
    agent_skills_1.agentSkills,
    readme_1.readme,
    tests_1.tests,
    ci_1.ci,
    linter_1.linter,
    deps_manifest_1.depsManifest,
    dev_env_1.devEnv,
    type_config_1.typeConfig,
    license_1.license,
    contributing_1.contributing,
    pre_commit_1.preCommit,
    size_1.size,
];
exports.SIGNAL_BY_ID = Object.fromEntries(exports.SIGNALS.map((s) => [s.id, s]));
function runAllSignals(repoPath) {
    return exports.SIGNALS.map((s) => {
        try {
            return s.check(repoPath);
        }
        catch (err) {
            return {
                pass: 0,
                id: s.id,
                label: s.label,
                detail: `check errored: ${err.message}`,
            };
        }
    });
}


/***/ }),

/***/ 324:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.license = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const CANDIDATES = [
    "LICENSE",
    "LICENSE.md",
    "LICENSE.txt",
    "LICENCE",
    "LICENCE.md",
    "LICENCE.txt",
    "COPYING",
    "COPYING.md",
    "COPYING.txt",
    "UNLICENSE",
    "LICENSE-MIT",
    "LICENSE-APACHE",
    "MIT-LICENSE",
    "MIT-LICENSE.txt",
    "MIT-LICENSE.md",
];
// A folder named like the file (kotlin's `license/`) is not one, but the
// licence it holds is.
const IN_FOLDER = ["license", "licence"].flatMap((d) => CANDIDATES.map((c) => `${d}/${c}`));
// Tried last. PostgreSQL's licence is its COPYRIGHT file; others name theirs in the file name
// (`LICENSE-ScyllaDB-Source-Available.md`), beside notices for bundled code and license-check tooling.
const NAMED_RE = /^(copyright|licen[cs]e-[\w.-]+)$/i;
const NOTICE_RE = /third|3rd|binary|header|template|history|notice|check|report|\.([cm]?[jt]s|json|ya?ml|toml|sh|py|rb|go|xml|csv)$/i;
function namedLicense(repo) {
    try {
        const hit = (0, node_fs_1.readdirSync)(repo)
            .sort()
            .find((f) => NAMED_RE.test(f) && !NOTICE_RE.test(f) && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, f)));
        return hit ?? null;
    }
    catch {
        return null;
    }
}
// REUSE keeps one SPDX-named file per licence in `LICENSES/` and makes a root
// LICENSE optional. Exact spelling: a `licenses/` folder is often vendored notices.
function reuseLicenses(repo) {
    const abs = (0, node_path_1.join)(repo, "LICENSES");
    try {
        // Compared against the listing, not opened by path: a case-insensitive disk would let `licenses/` through.
        if (!(0, node_fs_1.readdirSync)(repo).includes("LICENSES") || (0, helpers_1.entryKind)(repo, abs) !== "dir") {
            return null;
        }
        return (0, node_fs_1.readdirSync)(abs).some((f) => /^[A-Za-z0-9.+-]+\.txt$/.test(f) && (0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(abs, f)))
            ? "LICENSES"
            : null;
    }
    catch {
        return null;
    }
}
exports.license = {
    id: "license",
    label: "License file",
    description: "A license, so it's clear what may be done with the code.",
    improveSuggestion: "Add a LICENSE (or COPYING) file — MIT, Apache-2.0, BSD, GPL, etc. — at the repo root.",
    check: (repo) => {
        const m = (0, helpers_1.firstFile)(repo, CANDIDATES) ?? (0, helpers_1.firstFile)(repo, IN_FOLDER) ?? reuseLicenses(repo) ?? namedLicense(repo);
        if (m) {
            return {
                pass: 1,
                id: "license",
                matchedPath: m,
                label: "License file",
                detail: "License present",
            };
        }
        return {
            pass: 0,
            id: "license",
            label: "License file",
            detail: "No LICENSE/COPYING file",
        };
    },
};


/***/ }),

/***/ 767:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.BUILD_FILE_LINTERS = exports.LINTER_FILES = void 0;
// Files that only exist to configure a linter or formatter for source code, by the
// tool's documented default name. Linters for docs or config files (Markdown, YAML,
// Dockerfiles) are left out: they give an agent editing code no feedback.
exports.LINTER_FILES = [
    // ESLint (the .eslintrc family is ignored by ESLint 10 but still names the project's rules)
    "eslint.config.js",
    "eslint.config.mjs",
    "eslint.config.cjs",
    "eslint.config.ts",
    "eslint.config.mts",
    "eslint.config.cts",
    ".eslintrc",
    ".eslintrc.js",
    ".eslintrc.cjs",
    ".eslintrc.json",
    ".eslintrc.yaml",
    ".eslintrc.yml",
    // Prettier
    ".prettierrc",
    ".prettierrc.json",
    ".prettierrc.json5",
    ".prettierrc.yaml",
    ".prettierrc.yml",
    ".prettierrc.toml",
    ".prettierrc.js",
    ".prettierrc.mjs",
    ".prettierrc.cjs",
    ".prettierrc.ts",
    ".prettierrc.mts",
    ".prettierrc.cts",
    "prettier.config.js",
    "prettier.config.mjs",
    "prettier.config.cjs",
    "prettier.config.ts",
    "prettier.config.mts",
    "prettier.config.cts",
    // Other JS/TS and CSS tools
    "biome.json",
    "biome.jsonc",
    ".biome.json",
    ".biome.jsonc",
    ".oxlintrc.json",
    ".oxlintrc.jsonc",
    "oxlint.config.ts",
    "oxlint.config.mts",
    ".oxfmtrc.json",
    ".oxfmtrc.jsonc",
    "oxfmt.config.ts",
    "oxfmt.config.mts",
    "dprint.json",
    "dprint.jsonc",
    ".dprint.json",
    ".dprint.jsonc",
    ".config/dprint.json",
    ".config/dprint.jsonc",
    "stylelint.config.js",
    "stylelint.config.mjs",
    "stylelint.config.cjs",
    "stylelint.config.ts",
    ".stylelintrc",
    ".stylelintrc.json",
    ".stylelintrc.yaml",
    ".stylelintrc.yml",
    ".stylelintrc.js",
    ".stylelintrc.mjs",
    ".stylelintrc.cjs",
    "xo.config.js",
    "xo.config.mjs",
    "xo.config.ts",
    "xo.config.mts",
    "tslint.json",
    // Python
    "ruff.toml",
    ".ruff.toml",
    ".pylintrc",
    "pylintrc",
    ".flake8",
    ".isort.cfg",
    ".style.yapf",
    // Rust, Go
    "rustfmt.toml",
    ".rustfmt.toml",
    "clippy.toml",
    ".clippy.toml",
    ".golangci.yml",
    ".golangci.yaml",
    ".golangci.toml",
    ".golangci.json",
    "golangci.yml",
    "golangci.yaml",
    "staticcheck.conf",
    // Ruby, Swift, PHP
    ".rubocop.yml",
    ".standard.yml",
    ".swiftlint.yml",
    ".swiftformat",
    ".swift-format",
    "phpstan.neon",
    "phpstan.neon.dist",
    "phpstan.dist.neon",
    "psalm.xml",
    "psalm.xml.dist",
    "phpcs.xml",
    ".phpcs.xml",
    "phpcs.xml.dist",
    ".phpcs.xml.dist",
    ".php-cs-fixer.php",
    ".php-cs-fixer.dist.php",
    "pint.json",
    ".styleci.yml",
    "ecs.php",
    ".phan/config.php",
    // JVM
    "checkstyle.xml",
    "config/checkstyle/checkstyle.xml",
    "config/codenarc/codenarc.xml",
    "detekt.yml",
    "config/detekt/detekt.yml",
    ".scalafmt.conf",
    ".scalafix.conf",
    // .NET
    ".globalconfig",
    "stylecop.json",
    "fsharplint.json",
    ".csharpierrc",
    ".csharpierrc.json",
    ".csharpierrc.yaml",
    // Functional and BEAM languages
    ".hlint.yaml",
    "fourmolu.yaml",
    ".stylish-haskell.yaml",
    ".ocamlformat",
    ".ocplint",
    ".credo.exs",
    ".formatter.exs",
    "elvis.config",
    ".clj-kondo/config.edn",
    ".cljfmt.edn",
    "cljfmt.edn",
    // C / C++, Dart, Lua, Zig, Crystal
    ".clang-format",
    "_clang-format",
    ".clang-tidy",
    ".clang-tidy.yml",
    "CPPLINT.cfg",
    "analysis_options.yaml",
    "stylua.toml",
    ".stylua.toml",
    ".luacheckrc",
    "selene.toml",
    "zlint.json",
    ".ameba.yml",
    // Julia, R, Perl, Shell, PowerShell, Solidity, Terraform
    ".JuliaFormatter.toml",
    ".lintr",
    "air.toml",
    ".perlcriticrc",
    ".perltidyrc",
    ".shellcheckrc",
    "PSScriptAnalyzerSettings.psd1",
    ".solhint.json",
    ".tflint.hcl",
    // Multi-language runners
    ".github/linters",
    ".mega-linter.yml",
    ".trunk/trunk.yaml",
    "treefmt.toml",
    ".treefmt.toml",
];
// Gradle and Maven usually configure these in the build file rather than a file of their own.
exports.BUILD_FILE_LINTERS = /com\.diffplug\.spotless|spotless-maven-plugin|maven-checkstyle-plugin|maven-pmd-plugin|spotbugs|net\.ltgt\.errorprone|error_prone_core|palantir-java-format|com\.palantir\.java-format|fmt-maven-plugin|formatter-maven-plugin|io\.gitlab\.arturbosch\.detekt|dev\.detekt|org\.jlleitschuh\.gradle\.ktlint|org\.jmailen\.kotlinter|com\.ncorti\.ktfmt|\bid\s*(?:\(\s*)?["'](?:checkstyle|pmd|codenarc)["']|apply\s+plugin:\s*["'](?:checkstyle|pmd|codenarc)["']/;


/***/ }),

/***/ 809:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.linter = exports.LINTER_IN_FILE = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const linter_files_1 = __nccwpck_require__(767);
const nearby_1 = __nccwpck_require__(280);
// A plain .editorconfig (indent, charset) is tool-neutral and stays a fail; these
// prefixes are keys only dotnet format / Roslyn, Fantomas or ktlint read.
const EDITORCONFIG_TOOL_RE = /^[ \t]*(?:dotnet|csharp|visual_basic|fsharp|ktlint)_/m;
// TreatWarningsAsErrors is left out: it hardens whatever warnings exist but
// configures no analyzer.
const BUILD_PROPS_RE = /<EnforceCodeStyleInBuild>\s*true\s*<|<Analysis(?:Level|Mode)>/i;
// Top-level only: the same names under devDependencies install a tool, not configure it.
const PACKAGE_JSON_KEYS = ["eslintConfig", "prettier", "stylelint", "xo", "standard"];
function hasPackageJsonKey(text) {
    try {
        const pkg = JSON.parse(text);
        if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) {
            return false;
        }
        return PACKAGE_JSON_KEYS.some((k) => pkg[k] != null);
    }
    catch {
        return false;
    }
}
const test = (re) => (text) => re.test(text);
const PY_LINT_SECTION = /^\[(flake8|pylint|isort|pycodestyle|pep8|pydocstyle)\b/m;
// Files that configure a linter in some repos and not in others.
exports.LINTER_IN_FILE = [
    { file: "pyproject.toml", matches: test(/\[tool\.(ruff|black|flake8|pylint|mypy|isort|yapf)/) },
    { file: ".editorconfig", matches: test(EDITORCONFIG_TOOL_RE) },
    { file: "Directory.Build.props", matches: test(BUILD_PROPS_RE) },
    { file: "package.json", matches: hasPackageJsonKey },
    { file: "deno.json", matches: test(/"(lint|fmt)"\s*:/) },
    { file: "deno.jsonc", matches: test(/"(lint|fmt)"\s*:/) },
    { file: "tox.ini", matches: test(PY_LINT_SECTION) },
    // Packaging metadata and pytest settings live here too; only a linter section counts.
    { file: "setup.cfg", matches: test(PY_LINT_SECTION) },
    { file: "Cargo.toml", matches: test(/^\[(workspace\.)?lints[\].]/m) },
    { file: "build.zig", matches: test(/\baddFmt\b/) },
    { file: "rebar.config", matches: test(/\berlfmt\b/) },
    { file: "foundry.toml", matches: test(/^\[fmt\]/m) },
    { file: "build.gradle", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
    { file: "build.gradle.kts", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
    { file: "settings.gradle", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
    { file: "settings.gradle.kts", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
    { file: "gradle/libs.versions.toml", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
    { file: "pom.xml", matches: test(linter_files_1.BUILD_FILE_LINTERS) },
];
// Java projects keep Checkstyle rules wherever their build points: `checkstyle/`,
// `style/`, `codestyle/`, `.baseline/checkstyle/`, `src/checkstyle/`.
const CHECKSTYLE_RE = /(^|\/)[^/]*checkstyle[^/]*\.xml$/i;
exports.linter = {
    id: "linter",
    label: "Linter / formatter config",
    description: "A linter, so the agent gets style feedback right away instead of guessing.",
    improveSuggestion: "Configure a linter/formatter (ESLint+Prettier, Biome, Ruff, rustfmt+clippy, golangci-lint, .NET rules in .editorconfig) and commit the config.",
    check: (repo) => {
        const m = (0, nearby_1.findNear)(repo, { names: linter_files_1.LINTER_FILES, kind: "any" });
        if (m) {
            return {
                pass: 1,
                id: "linter",
                matchedPath: m,
                detail: "Config detected",
                label: "Linter / formatter config",
            };
        }
        // One search over every shared file, so the folder listings are read once.
        const inFile = (0, nearby_1.findNear)(repo, {
            names: exports.LINTER_IN_FILE.map((f) => f.file),
            accept: (rel) => {
                const entry = exports.LINTER_IN_FILE.find((f) => rel.toLowerCase().endsWith(f.file.toLowerCase()));
                return !!entry && entry.matches((0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo));
            },
        });
        if (inFile) {
            return {
                pass: 1,
                id: "linter",
                matchedPath: inFile,
                label: "Linter / formatter config",
                detail: `Configured in ${inFile}`,
            };
        }
        // Not under a skipped folder: CI writes `build/logs/checkstyle.xml` as a report.
        const [checkstyle] = (0, helpers_1.walkFind)(repo, (rel) => CHECKSTYLE_RE.test(rel) && !rel.split("/").slice(0, -1).some(nearby_1.isSkippedDir), 2, 1);
        const late = checkstyle ?? (0, nearby_1.findInWorkspaces)(repo, { names: linter_files_1.LINTER_FILES, kind: "any" });
        if (late) {
            return {
                pass: 1,
                id: "linter",
                matchedPath: late,
                detail: "Config detected",
                label: "Linter / formatter config",
            };
        }
        return {
            pass: 0,
            id: "linter",
            label: "Linter / formatter config",
            detail: "No linter/formatter config found",
        };
    },
};


/***/ }),

/***/ 280:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.MAX_CHILD_DIRS = exports.isSkippedDir = void 0;
exports.childDirs = childDirs;
exports.findNear = findNear;
exports.findInWorkspaces = findInWorkspaces;
exports.foldersNamed = foldersNamed;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
// Folders holding samples, docs, fixtures or someone else's code: a manifest or
// config there describes that code, not the repo.
const SKIP = new Set([
    "bench",
    "benchmark",
    "benchmarks",
    "build",
    "demo",
    "demos",
    "deps",
    "dist",
    "doc",
    "docs",
    "e2e",
    "example",
    "examples",
    "extern",
    "external",
    "fixtures",
    "node_modules",
    "out",
    "playground",
    "reports",
    "sample",
    "samples",
    "site",
    "spec",
    "target",
    "template",
    "templates",
    "test",
    "testdata",
    "test-resources",
    "test_resources",
    "tests",
    "third-party",
    "third_party",
    "thirdparty",
    "tmp",
    "vendor",
    "website",
]);
const isSkippedDir = (name) => SKIP.has(name.toLowerCase());
exports.isSkippedDir = isSkippedDir;
// A hostile root with thousands of folders must not cost thousands of listings.
exports.MAX_CHILD_DIRS = 64;
/** Top-level folders a repo keeps its own code in (`src/`, `dotnet/`, `app/`), in a stable order. */
function childDirs(repo) {
    let entries = [];
    try {
        entries = (0, node_fs_1.readdirSync)(repo).sort();
    }
    catch {
        return [];
    }
    const dirs = [];
    for (const e of entries) {
        if (dirs.length >= exports.MAX_CHILD_DIRS) {
            break;
        }
        if (e.startsWith(".") || (0, exports.isSkippedDir)(e)) {
            continue;
        }
        if ((0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, e)) === "dir") {
            dirs.push(e);
        }
    }
    return dirs;
}
// Where monorepos keep their packages, one folder further down than `childDirs` looks.
const WORKSPACES = new Set(["apps", "crates", "libs", "modules", "packages", "services"]);
function workspaceDirs(repo) {
    return childDirs(repo)
        .filter((d) => WORKSPACES.has(d.toLowerCase()))
        .flatMap((d) => childDirs((0, node_path_1.join)(repo, d)).map((c) => `${d}/${c}`))
        .slice(0, exports.MAX_CHILD_DIRS);
}
/**
 * The first match at the root, else in a top-level folder. Root first, so a repo's
 * own file always wins over a subproject's. Returns the on-disk relative path.
 */
function findNear(repo, spec) {
    return findIn(repo, ["", ...childDirs(repo)], spec);
}
/** The same search in a monorepo's packages (`packages/core/`). By name only: Live Score fetches no contents there. */
function findInWorkspaces(repo, spec) {
    return findIn(repo, workspaceDirs(repo), spec);
}
function findIn(repo, bases, spec) {
    const resolve = (0, helpers_1.createResolver)(repo);
    const kind = spec.kind ?? "file";
    const accept = spec.accept ?? (() => true);
    const fits = (rel) => {
        const abs = (0, node_path_1.join)(repo, rel);
        if (kind === "file" && !(0, helpers_1.isFileEntry)(repo, abs))
            return false;
        if (kind === "dir" && (0, helpers_1.entryKind)(repo, abs) !== "dir")
            return false;
        return accept(rel);
    };
    for (const base of bases) {
        for (const name of spec.names ?? []) {
            const rel = resolve(base ? `${base}/${name}` : name);
            if (rel && fits(rel)) {
                return rel;
            }
        }
        if (!spec.patterns?.length) {
            continue;
        }
        let entries = [];
        try {
            entries = (0, node_fs_1.readdirSync)(base ? (0, node_path_1.join)(repo, base) : repo).sort();
        }
        catch {
            continue;
        }
        for (const re of spec.patterns) {
            for (const e of entries) {
                const rel = base ? `${base}/${e}` : e;
                if (re.test(e) && fits(rel)) {
                    return rel;
                }
            }
        }
    }
    return null;
}
// Bounded, so a repo without the folder doesn't cost a full walk.
const PARENT_DEPTH = 3;
const NO_DESCENT = new Set(["node_modules", ".git", "vendor", "target"]);
/** Every folder at one of these paths (`.cursor/rules`) in the repo or a subdirectory, the root's first. */
function foldersNamed(repo, names) {
    const found = [];
    // Each real folder once: many links to one would have the caller read it per link, which is quadratic.
    const seen = new Set();
    const own = new Set(names.map((n) => n.split("/")[0]));
    // One resolver for the whole scan: a fresh one re-lists every parent per folder,
    // which is quadratic on a root with thousands of folders.
    const resolve = (0, helpers_1.createResolver)(repo);
    const visit = (rel, depth) => {
        for (const name of names) {
            const dir = resolve(rel ? `${rel}/${name}` : name);
            if (!dir || (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, dir)) !== "dir")
                continue;
            const real = node_fs_1.realpathSync.native((0, node_path_1.join)(repo, dir));
            if (seen.has(real))
                continue;
            seen.add(real);
            found.push(dir);
        }
        if (depth >= PARENT_DEPTH)
            return;
        let entries = [];
        try {
            entries = (0, node_fs_1.readdirSync)(rel ? (0, node_path_1.join)(repo, rel) : repo).sort();
        }
        catch { }
        for (const e of entries) {
            if (NO_DESCENT.has(e) || own.has(e.toLowerCase()))
                continue;
            const child = rel ? `${rel}/${e}` : e;
            if ((0, helpers_1.isRealDir)((0, node_path_1.join)(repo, child)))
                visit(child, depth + 1);
        }
    };
    visit("", 0);
    return found;
}


/***/ }),

/***/ 213:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.openhandsSetup = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const LABEL = ".openhands/setup.sh";
const REL = ".openhands/setup.sh";
exports.openhandsSetup = {
    label: LABEL,
    id: "openhands_setup",
    description: "`.openhands/setup.sh`, which OpenHands Enterprise runs before the first turn, and you run by hand elsewhere, to set up the dev environment.",
    improveSuggestion: "Add a `.openhands/setup.sh` that installs dependencies and prepares the project so OpenHands can run tests and lints out of the box.",
    check: (repo) => {
        const rel = (0, helpers_1.resolveRelative)(repo, REL);
        if (!rel || !(0, helpers_1.isFileEntry)(repo, (0, node_path_1.join)(repo, rel))) {
            return {
                pass: 0,
                label: LABEL,
                id: "openhands_setup",
                detail: "No .openhands/setup.sh",
            };
        }
        const len = (0, helpers_1.readSafe)((0, node_path_1.join)(repo, rel), repo).trim().length;
        if (len === 0) {
            return {
                pass: 0.2,
                label: LABEL,
                matchedPath: rel,
                id: "openhands_setup",
                detail: "Empty .openhands/setup.sh",
            };
        }
        return {
            pass: 1,
            label: LABEL,
            matchedPath: rel,
            id: "openhands_setup",
            detail: `Setup script present (${(0, helpers_1.characters)(len)})`,
        };
    },
};


/***/ }),

/***/ 406:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.preCommit = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
const LEFTHOOK = ["yml", "yaml", "toml", "json", "jsonc"].flatMap((ext) => [
    `lefthook.${ext}`,
    `.lefthook.${ext}`,
    `.config/lefthook.${ext}`,
]);
const CANDIDATES = [
    ".pre-commit-config.yaml",
    // pre-commit itself reads only `.yaml`; prek reads both, and `prek.toml`.
    ".pre-commit-config.yml",
    "prek.toml",
    ".husky",
    ".vite-hooks",
    ".huskyrc",
    ".huskyrc.json",
    ...LEFTHOOK,
    ".simple-git-hooks.js",
    ".simple-git-hooks.cjs",
    ".simple-git-hooks.mjs",
    ".simple-git-hooks.json",
    "simple-git-hooks.js",
    "simple-git-hooks.cjs",
    "simple-git-hooks.mjs",
    "simple-git-hooks.json",
    ".rusty-hook.toml",
    "rusty-hook.toml",
    ".overcommit.yml",
    "captainhook.json",
    "grumphp.yml",
    "grumphp.yaml",
    "grumphp.yml.dist",
    "grumphp.yaml.dist",
    "grumphp.dist.yml",
    "grumphp.dist.yaml",
    "hk.pkl",
];
// simple-git-hooks and yorkie read a top-level key; Husky up to v4 read `husky.hooks`.
function packageJsonHooks(text) {
    try {
        const pkg = JSON.parse(text);
        return !!pkg && typeof pkg === "object" && !!(pkg["simple-git-hooks"] || pkg.gitHooks || pkg.husky?.hooks);
    }
    catch {
        return false;
    }
}
// [ \t], not \s: with `m`, \s spans newlines and a file of blank lines goes quadratic.
const CARGO_HUSKY_RE = /^[ \t]*cargo-husky[ \t]*=/m;
// Git never runs a hook from the tree, so a repo without a framework commits the script
// (`.githooks/pre-commit`, `tools/pre-push`) and a setup step copies, links or points
// `core.hooksPath` at it. The name is git's own, so it is enough without
// reading the file, except that a source extension also needs a hooks folder: `src/commands/pre-commit.ts` is a program.
const HOOK_SCRIPT_RE = /(^|\/)(pre-(commit|push)(\.(sh|bash|ps1))?|(\.[\w-]*hooks|git-?hooks|hooks)\/pre-(commit|push)\.(py|rb|pl|[cm]?js|ts)|(\.[\w-]*hooks|git-?hooks)\/pre-(commit|push)\/[^/]+)$/;
// Scripts here are run by an agent or a CI job, not by git.
const NOT_GIT = new Set([".agents", ".claude", ".codex", ".cursor", ".gemini", ".openhands", ".github", "skills"]);
function hookScript(repo) {
    const [hit] = (0, helpers_1.walkFind)(repo, (rel) => HOOK_SCRIPT_RE.test(rel) &&
        !rel
            .split("/")
            .slice(0, -1)
            .some((d) => (0, nearby_1.isSkippedDir)(d) || NOT_GIT.has(d)), 4, 1);
    return hit ?? null;
}
exports.preCommit = {
    id: "pre_commit",
    label: "Pre-commit / git hooks",
    description: "Pre-commit hooks catch problems before the agent waits on CI.",
    improveSuggestion: "Set up pre-commit (.pre-commit-config.yaml), husky, or lefthook to run format+lint on every commit.",
    check: (repo) => {
        const resolve = (0, helpers_1.createResolver)(repo);
        let m = CANDIDATES.map(resolve).find(Boolean) ?? null;
        if (!m) {
            const pkg = resolve("package.json");
            if (pkg && packageJsonHooks((0, helpers_1.readSafe)((0, node_path_1.join)(repo, pkg), repo)))
                m = pkg;
        }
        if (!m) {
            const cargo = resolve("Cargo.toml");
            if (cargo && CARGO_HUSKY_RE.test((0, helpers_1.readSafe)((0, node_path_1.join)(repo, cargo), repo)))
                m = cargo;
        }
        if (m) {
            return {
                pass: 1,
                matchedPath: m,
                id: "pre_commit",
                label: "Pre-commit / git hooks",
                detail: "Hook framework configured",
            };
        }
        const script = hookScript(repo);
        if (script) {
            return {
                pass: 1,
                id: "pre_commit",
                matchedPath: script,
                label: "Pre-commit / git hooks",
                detail: "Hook script committed",
            };
        }
        return {
            pass: 0,
            id: "pre_commit",
            label: "Pre-commit / git hooks",
            detail: "No hook config or committed hook script detected",
        };
    },
};


/***/ }),

/***/ 601:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.readme = exports.CANDIDATES = void 0;
const node_path_1 = __nccwpck_require__(760);
const helpers_1 = __nccwpck_require__(742);
// GitHub renders .github/ ahead of the root, but a root README is what agents open first.
exports.CANDIDATES = [
    "README.md",
    "README.rst",
    "README.adoc",
    "README.asciidoc",
    "README.asc",
    "README.markdown",
    "README.txt",
    "README",
    ".github/README.md",
    "docs/README.md",
];
exports.readme = {
    id: "readme",
    label: "README",
    description: "A README with enough detail for the agent to learn the project.",
    improveSuggestion: "Expand your README to cover what the project does, how to install, the common commands, and the high-level layout.",
    check: (repo) => {
        // Anything but a folder: a `readme/` of screenshots must not hide `.github/README.md`;
        // a dangling link reads as empty.
        const resolve = (0, helpers_1.createResolver)(repo);
        const rel = exports.CANDIDATES.map(resolve).find((r) => r && (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, r)) !== "dir");
        const p = rel ? (0, node_path_1.join)(repo, rel) : null;
        if (!p) {
            return {
                pass: 0,
                id: "readme",
                label: "README",
                detail: "No README found",
            };
        }
        const len = (0, helpers_1.readSafe)(p, repo).trim().length;
        if (len < 200) {
            return {
                id: "readme",
                label: "README",
                pass: 0.3,
                detail: `README thin (${(0, helpers_1.characters)(len)})`,
                matchedPath: p,
            };
        }
        if (len < 1000) {
            return {
                pass: 0.7,
                id: "readme",
                matchedPath: p,
                label: "README",
                detail: `README present (${(0, helpers_1.characters)(len)})`,
            };
        }
        return {
            pass: 1,
            id: "readme",
            matchedPath: p,
            label: "README",
            detail: `README detailed (${(0, helpers_1.characters)(len)})`,
        };
    },
};


/***/ }),

/***/ 746:
/***/ (function(__unused_webpack_module, exports, __nccwpck_require__) {

"use strict";

var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.size = void 0;
exports.safeIgnoreLines = safeIgnoreLines;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const ignore_1 = __importDefault(__nccwpck_require__(298));
const helpers_1 = __nccwpck_require__(742);
const BASELINE_IGNORE = ["node_modules", ".git", "vendor", "target", "dist", "build", ".next"];
const CAP = 10000;
const MAX_DEPTH = 8;
// Folders holding only dotfiles add no files, so CAP alone never stops a tree of
// them. Real walks reach CAP within ~2,300 folders (airflow, vscode).
const MAX_DIRS = 20000;
// `ignore` compiles each line to a backtracking regex and tests it against every
// path, so a hostile .gitignore plus hostile file names can stall the walk. A
// line's cost grows with the power of the `*`s sharing a segment, and the walk's
// with lines × path length; both are bounded below. Real lines carry at most three
// wildcards (`**/*.tfstate.*`). Dropping a line or a match can only raise the count.
const MAX_IGNORE_LINES = 1000;
const MAX_IGNORE_LINE_LENGTH = 256;
const MAX_STARS_PER_SEGMENT = 2;
const MAX_WILDCARDS = 3;
// Roughly regex steps; real repos use under a third of it (airflow: 1.3e8).
const IGNORE_WORK_BUDGET = 5e8;
// A run of `**` segments means what one does, and nesting them is exponential.
const GLOBSTAR_RUN = /(?<=^|\/)\*\*(?:\/\*\*)+(?=\/|$)/g;
function segmentStars(line) {
    return line.split("/").map((seg) => (seg === "**" ? 0 : (seg.match(/\*/g)?.length ?? 0)));
}
// `ignore` compiles lazily and throws on a line like `[z-?]`, which would fail the whole check.
function compiles(line) {
    try {
        (0, ignore_1.default)().add(line).ignores("a");
        // A `!` line is compiled only once something is ignored.
        (0, ignore_1.default)().add(["*", line]).ignores("a");
        return true;
    }
    catch {
        return false;
    }
}
function safeIgnoreLines(text) {
    const out = [];
    for (const raw of text.split(/\r?\n/)) {
        if (out.length >= MAX_IGNORE_LINES) {
            break;
        }
        if (raw.trim() === "" || raw.startsWith("#") || raw.length > MAX_IGNORE_LINE_LENGTH) {
            continue;
        }
        const line = raw.replace(GLOBSTAR_RUN, "**");
        const stars = segmentStars(line);
        const globstars = line.split("/").filter((seg) => seg === "**").length;
        if (Math.max(...stars) <= MAX_STARS_PER_SEGMENT &&
            stars.reduce((a, b) => a + b, globstars) <= MAX_WILDCARDS &&
            compiles(line)) {
            out.push(line);
        }
    }
    return out;
}
// What one path costs to test: two `*`s in a segment rescan it per candidate split.
function matchWork(path, lines, quadratic) {
    const longest = quadratic ? Math.max(...path.split("/").map((seg) => seg.length)) : 0;
    return path.length * (lines + quadratic * longest);
}
exports.size = {
    id: "size",
    label: "Manageable size",
    description: "Very large repos strain the agent's context window.",
    improveSuggestion: "If possible, split into smaller modules or carve out a focused entry path. Document where to start in AGENTS.md.",
    check: (repo) => {
        const base = (0, ignore_1.default)().add(BASELINE_IGNORE);
        const lines = safeIgnoreLines((0, helpers_1.readSafe)((0, node_path_1.join)(repo, ".gitignore"), repo));
        const ig = (0, ignore_1.default)().add(BASELINE_IGNORE).add(lines);
        const quadratic = lines.filter((l) => segmentStars(l).some((n) => n > 1)).length;
        let count = 0;
        let dirs = 0;
        let work = 0;
        const visit = (dir, depth) => {
            if (count > CAP || depth > MAX_DEPTH || ++dirs > MAX_DIRS) {
                return;
            }
            let entries = [];
            try {
                entries = (0, node_fs_1.readdirSync)(dir);
            }
            catch {
                return;
            }
            for (const e of entries) {
                if (e.startsWith(".")) {
                    continue;
                }
                const abs = (0, node_path_1.join)(dir, e);
                const kind = (0, helpers_1.entryKind)(repo, abs);
                if (!kind) {
                    continue;
                }
                // A link to a folder counts as the one file git stores.
                const descend = kind === "dir" && (0, helpers_1.isRealDir)(abs);
                const rel = (0, node_path_1.relative)(repo, abs).split(node_path_1.sep).join("/");
                const path = descend ? `${rel}/` : rel;
                work += matchWork(path, lines.length, quadratic);
                if ((work <= IGNORE_WORK_BUDGET ? ig : base).ignores(path)) {
                    continue;
                }
                if (descend) {
                    visit(abs, depth + 1);
                }
                else {
                    count++;
                }
                if (count > CAP) {
                    return;
                }
            }
        };
        visit(repo, 0);
        if (dirs > MAX_DIRS) {
            return {
                pass: 0.2,
                id: "size",
                label: "Manageable size",
                detail: `${MAX_DIRS.toLocaleString("en-US")}+ folders — very large`,
            };
        }
        if (count < 50) {
            return {
                pass: 0.9,
                id: "size",
                label: "Manageable size",
                detail: `${count} files — very small`,
            };
        }
        if (count < 500) {
            return {
                pass: 1,
                id: "size",
                detail: `${count} files`,
                label: "Manageable size",
            };
        }
        if (count < 2000) {
            return {
                pass: 0.8,
                id: "size",
                detail: `${count} files`,
                label: "Manageable size",
            };
        }
        if (count < 5000) {
            return {
                pass: 0.5,
                id: "size",
                label: "Manageable size",
                detail: `${count} files — large`,
            };
        }
        return {
            pass: 0.2,
            id: "size",
            label: "Manageable size",
            detail: count > CAP ? `${CAP}+ files — very large` : `${count} files — very large`,
        };
    },
};


/***/ }),

/***/ 218:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.tests = void 0;
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const details_1 = __nccwpck_require__(723);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
const DIRS = ["tests", "test", "__tests__", "spec", "specs", "src/test", "testsuite"];
// A module's own suite one level down: Gradle/Maven `app/src/test`, Kotlin
// Multiplatform `src/commonTest`, `guava-tests/test`.
const MODULE_DIRS = ["tests", "test", "__tests__", "spec", "src/test"];
// Source sets named `<x>Test` (commonTest, jvmTest, androidTest, integTest).
const SOURCE_SET_RE = /^[a-z]\w*Test$/;
// .NET and Xcode name test projects `App.Tests` / `AppTests`. Case-sensitive, so `contests/` stays out.
const TEST_PROJECT_RE = /^[\w.-]+Tests$/;
const CODE_EXT = "(?:[cm]?[jt]sx?|vue|svelte|py|rb|go|rs|java|kts?|swift|cs|fs|php|dart|exs?|lua|c|cc|cpp|cxx|hpp|m|mm|scala|groovy|clj[cs]?|hs|ml|nim|cr|jl|[rR]|erl|gleam|sh)";
// Each tested against the file name alone, so none can backtrack across a path.
const TEST_FILE_RES = [
    new RegExp(`^.+[._](test|spec)\\.${CODE_EXT}$`),
    /^test_.+\.(py|c|cc|cpp)$/,
    /^tests?\.py$/,
    /^.+_unittest\.(c|cc|cpp)$/,
    /^.+(Tests?|TestCase|Spec|Suite)\.(java|kts?|scala|groovy|php|cs|fs|swift|m|mm|hs)$/,
    /^.+[a-z0-9]IT\.(java|kt)$/,
    /^.+_(SUITE|tests)\.erl$/,
    /^test-.+\.[rR]$/,
];
// Perl's `t/*.t`, the root `test.js` of a small npm package, and anything Jest
// runs by default from a `__tests__/` folder (react-router's `*-test.tsx`).
// Git's own suite is `t/t0000-basic.sh`.
const PATH_RES = [
    /(^|\/)t\/[^/]+\.t$/,
    /(^|\/)t\/t\d+-[^/]+\.sh$/,
    /^test\.[cm]?[jt]s$/,
    /(^|\/)__tests__\/[^/]+\.[cm]?[jt]sx?$/,
];
function isTestFile(rel) {
    const name = rel.slice(rel.lastIndexOf("/") + 1);
    return TEST_FILE_RES.some((re) => re.test(name)) || PATH_RES.some((re) => re.test(rel));
}
function listDirs(abs) {
    try {
        return (0, node_fs_1.readdirSync)(abs).sort();
    }
    catch {
        return [];
    }
}
function testDir(repo) {
    const resolve = (0, helpers_1.createResolver)(repo);
    const isDir = (rel) => !!rel && (0, helpers_1.entryKind)(repo, (0, node_path_1.join)(repo, rel)) === "dir";
    for (const d of DIRS) {
        const rel = resolve(d);
        if (isDir(rel)) {
            return rel;
        }
    }
    for (const name of listDirs(repo)) {
        if (TEST_PROJECT_RE.test(name) && isDir(name)) {
            return name;
        }
    }
    for (const base of ["", ...(0, nearby_1.childDirs)(repo)]) {
        if (base) {
            for (const d of MODULE_DIRS) {
                const rel = resolve(`${base}/${d}`);
                if (isDir(rel)) {
                    return rel;
                }
            }
        }
        const src = resolve(base ? `${base}/src` : "src");
        if (!isDir(src)) {
            continue;
        }
        for (const name of listDirs((0, node_path_1.join)(repo, src))) {
            if (SOURCE_SET_RE.test(name) && isDir(`${src}/${name}`)) {
                return `${src}/${name}`;
            }
        }
    }
    return null;
}
const NESTED_DEPTH = 4;
// A workspace member's suite, deeper than its test files are searched for: Rust's
// `crates/<name>/tests/`, Gradle's `modules/<name>/src/test/`, Symfony's
// `src/Symfony/Component/<Name>/Tests/`. A bare `test/` this deep is as often a route or a command.
function nestedTestDir(repo, rel = "", depth = 0) {
    const dirs = listDirs((0, node_path_1.join)(repo, rel)).filter((d) => !d.startsWith(".") && (0, helpers_1.isRealDir)((0, node_path_1.join)(repo, rel, d)));
    const inSrc = /(^|\/)src$/.test(rel);
    const at = (d) => (rel ? `${rel}/${d}` : d);
    const hit = dirs.find((d) => /^([Tt]ests|__tests__)$/.test(d) || (inSrc && (d === "test" || SOURCE_SET_RE.test(d))));
    if (hit)
        return at(hit);
    if (depth >= NESTED_DEPTH)
        return null;
    for (const d of dirs) {
        const found = (0, nearby_1.isSkippedDir)(d) ? null : nestedTestDir(repo, at(d), depth + 1);
        if (found)
            return found;
    }
    return null;
}
// npm writes this placeholder into every new package.json.
// Tested against the trimmed script: a trailing \s* after `[^&|;]*` backtracks quadratically.
const PLACEHOLDER_RE = /no test specified|^(exit\s+\d+|true|echo\b[^&|;]*)$/i;
function testScript(repo) {
    const pkg = (0, helpers_1.createResolver)(repo)("package.json");
    if (!pkg) {
        return false;
    }
    try {
        const script = JSON.parse((0, helpers_1.readSafe)((0, node_path_1.join)(repo, pkg), repo))?.scripts?.test;
        return typeof script === "string" && script.trim() !== "" && !PLACEHOLDER_RE.test(script.trim());
    }
    catch {
        return false;
    }
}
exports.tests = {
    id: "tests",
    label: "Test suite",
    description: "Tests the agent can run to check its changes.",
    improveSuggestion: "Add a tests/ (or test/, __tests__/, spec/) directory with runnable tests. Document how to run them in AGENTS.md.",
    check: (repo) => {
        const dir = testDir(repo);
        if (dir) {
            return {
                pass: 1,
                id: "tests",
                matchedPath: dir,
                label: "Test suite",
                detail: `${details_1.TESTS_DIR_DETAIL_PREFIX}${dir}`,
            };
        }
        // Go, Rust and JS keep tests beside the code by convention; that is a suite too.
        const [file] = (0, helpers_1.walkFind)(repo, isTestFile, 4, 1);
        if (file) {
            return {
                pass: 1,
                id: "tests",
                label: "Test suite",
                matchedPath: file,
                detail: `${details_1.TESTS_FILES_DETAIL_PREFIX} (${file})`,
            };
        }
        const nested = nestedTestDir(repo);
        if (nested) {
            return {
                pass: 1,
                id: "tests",
                label: "Test suite",
                matchedPath: nested,
                detail: `${details_1.TESTS_DIR_DETAIL_PREFIX}${nested}`,
            };
        }
        if (testScript(repo)) {
            return {
                pass: 0.7,
                id: "tests",
                label: "Test suite",
                matchedPath: "package.json",
                detail: details_1.TESTS_SCRIPT_DETAIL,
            };
        }
        return {
            pass: 0,
            id: "tests",
            label: "Test suite",
            detail: "No test directory or test files found",
        };
    },
};


/***/ }),

/***/ 158:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.typeConfig = exports.TYPE_IN_FILE = void 0;
const node_path_1 = __nccwpck_require__(760);
const details_1 = __nccwpck_require__(723);
const helpers_1 = __nccwpck_require__(742);
const nearby_1 = __nccwpck_require__(280);
// Type-checker configs for languages that are not typed by default.
const CONFIGS = [
    "tsconfig.json",
    "jsconfig.json",
    "deno.json",
    "deno.jsonc",
    ".flowconfig",
    "mypy.ini",
    ".mypy.ini",
    "pyrightconfig.json",
    "pyrefly.toml",
    "ty.toml",
    "sorbet/config",
    "Steepfile",
    "phpstan.neon",
    "phpstan.neon.dist",
    "phpstan.dist.neon",
    "phpstan/config.neon",
    "psalm.xml",
    "psalm.xml.dist",
    ".luaurc",
];
// Monorepos keep only `tsconfig.base.json` at the top; Laravel ships `phpstan.src.neon.dist`.
const CONFIG_PATTERNS = [/^tsconfig[.-][\w.-]+\.json$/i, /^phpstan\.[\w.-]+\.neon(\.dist)?$/i];
exports.TYPE_IN_FILE = [
    { file: "pyproject.toml", re: /\[tool\.(mypy|pyright|basedpyright|ty|pyrefly)[\].]/ },
    { file: "setup.cfg", re: /^\[mypy[\]-]/m },
];
const TYPED_LANG_FILES = {
    "cargo.toml": "Rust",
    "go.mod": "Go",
    "pom.xml": "Java",
    "build.gradle": "Java/Kotlin",
    "build.gradle.kts": "Java/Kotlin",
    "settings.gradle": "Java/Kotlin",
    "settings.gradle.kts": "Java/Kotlin",
    "build.sbt": "Scala",
    "build.sc": "Scala",
    "build.mill": "Scala",
    "package.swift": "Swift",
    "global.json": ".NET",
    "directory.packages.props": ".NET",
    "dune-project": "OCaml",
    "stack.yaml": "Haskell",
    "cabal.project": "Haskell",
    "build.zig": "Zig",
    "pubspec.yaml": "Dart",
    "shard.yml": "Crystal",
    "gleam.toml": "Gleam",
    "elm.json": "Elm",
    "spago.yaml": "PureScript",
    "spago.dhall": "PureScript",
    "rescript.json": "ReScript",
    "bsconfig.json": "ReScript",
    "v.mod": "V",
    "dub.json": "D",
    "dub.sdl": "D",
    "fpm.toml": "Fortran",
    "alire.toml": "Ada",
    "cmakelists.txt": "C/C++",
    "meson.build": "C/C++",
    "xmake.lua": "C/C++",
    "conanfile.txt": "C/C++",
    "conanfile.py": "C/C++",
    "vcpkg.json": "C/C++",
};
const TYPED_LANG_PATTERNS = [
    { re: /\.(csproj|fsproj|vbproj)$/i, lang: ".NET" },
    { re: /\.vcxproj$/i, lang: "C/C++" },
    // A Visual Studio solution may hold C#, F#, VB or C++ projects: typed either way.
    { re: /\.(sln|slnx)$/i, lang: ".NET/C++" },
    { re: /\.cabal$/i, lang: "Haskell" },
    { re: /\.nimble$/i, lang: "Nim" },
    { re: /\.opam$/i, lang: "OCaml" },
];
const NATIVE_PY_BACKEND_RE = /build-backend\s*=\s*["'](mesonpy|scikit_build_core\.build|py_build_cmake)/;
const baseName = (rel) => rel.slice(rel.lastIndexOf("/") + 1);
function langOf(rel) {
    const name = baseName(rel);
    return TYPED_LANG_FILES[name.toLowerCase()] ?? TYPED_LANG_PATTERNS.find((p) => p.re.test(name))?.lang ?? "typed";
}
function buildsPythonPackage(repo) {
    // numpy and scipy build their C extensions through a native build backend; the repo is still
    // Python. A pyproject.toml for helper scripts (llama.cpp) leaves a C++ repo C++.
    const pyproject = (0, helpers_1.createResolver)(repo)("pyproject.toml");
    return !!pyproject && NATIVE_PY_BACKEND_RE.test((0, helpers_1.readSafe)((0, node_path_1.join)(repo, pyproject), repo));
}
function typedLanguage(repo, pythonPackage) {
    const file = (0, nearby_1.findNear)(repo, {
        names: Object.keys(TYPED_LANG_FILES),
        patterns: TYPED_LANG_PATTERNS.map((p) => p.re),
        accept: (rel) => !(pythonPackage && langOf(rel) === "C/C++"),
    });
    if (file) {
        return { rel: file, lang: langOf(file) };
    }
    // An Xcode app has no Package.swift; its project is a folder.
    const xcode = (0, nearby_1.findNear)(repo, { patterns: [/\.xcodeproj$/i], kind: "dir" });
    return xcode ? { rel: xcode, lang: "Swift/Objective-C" } : null;
}
exports.typeConfig = {
    id: "type_config",
    label: "Type configuration",
    description: "Static types let the agent check call sites without running code.",
    improveSuggestion: "Add a type config (tsconfig.json for JS/TS, mypy.ini or pyrightconfig.json for Python, PHPStan for PHP). Compiled languages such as Rust, Go, Java, C#, Swift and C++ count once their build file is committed.",
    check: (repo) => {
        const config = (0, nearby_1.findNear)(repo, { names: CONFIGS, patterns: CONFIG_PATTERNS });
        if (config) {
            return {
                pass: 1,
                matchedPath: config,
                id: "type_config",
                label: "Type configuration",
                detail: "Type config present",
            };
        }
        for (const { file, re } of exports.TYPE_IN_FILE) {
            const rel = (0, nearby_1.findNear)(repo, { names: [file], accept: (r) => re.test((0, helpers_1.readSafe)((0, node_path_1.join)(repo, r), repo)) });
            if (rel) {
                return {
                    pass: 1,
                    id: "type_config",
                    label: "Type configuration",
                    matchedPath: rel,
                    detail: `Configured in ${rel}`,
                };
            }
        }
        const pythonPackage = buildsPythonPackage(repo);
        const typed = typedLanguage(repo, pythonPackage);
        if (typed) {
            return {
                pass: 1,
                id: "type_config",
                label: "Type configuration",
                matchedPath: typed.rel,
                detail: `${details_1.TYPED_LANGUAGE_DETAIL_PREFIX} (${typed.lang})`,
            };
        }
        const counts = (name) => !(pythonPackage && langOf(name) === "C/C++");
        const nested = (0, nearby_1.findInWorkspaces)(repo, {
            names: [...CONFIGS, ...Object.keys(TYPED_LANG_FILES)].filter(counts),
            patterns: [...CONFIG_PATTERNS, ...TYPED_LANG_PATTERNS.map((p) => p.re)],
        });
        if (nested) {
            const lang = langOf(nested);
            return {
                pass: 1,
                id: "type_config",
                label: "Type configuration",
                matchedPath: nested,
                detail: lang === "typed" ? "Type config present" : `${details_1.TYPED_LANGUAGE_DETAIL_PREFIX} (${lang})`,
            };
        }
        return {
            pass: 0,
            id: "type_config",
            label: "Type configuration",
            detail: "No type config found",
        };
    },
};


/***/ }),

/***/ 300:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.MODELS = void 0;
exports.MODELS = [
    {
        id: "claude-code",
        label: "Claude Code",
        rationale: "Loads CLAUDE.md (or `.claude/CLAUDE.md`) at the start of every session per Anthropic's memory docs, and AGENTS.md only when there is no CLAUDE.md or CLAUDE.md imports it with `@AGENTS.md`, so the instructions file and a fast test loop carry the most weight. Its skills live in `.claude/skills/`, not `.agents/skills/`.",
        sources: ["https://code.claude.com/docs/en/memory", "https://code.claude.com/docs/en/skills"],
        weights: {
            ci: 0.5,
            size: 0.5,
            tests: 1.0,
            readme: 0.7,
            linter: 0.6,
            dev_env: 0.9,
            license: 0.3,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 1.0,
            agent_skills: 0.4,
            cursor_rules: 0,
            pre_commit: 0.4,
            type_config: 0.6,
            contributing: 0.4,
            deps_manifest: 0.7,
            openhands_setup: 0,
        },
    },
    {
        id: "cursor",
        label: "Grok Build",
        rationale: "Scored as the Grok Build desktop app, formerly Cursor. Per its Rules docs, reads `.cursor/rules/*.mdc` (subfolders included) and AGENTS.md as its repo instructions, and loads skills from `.agents/skills/`, `.cursor/skills/`, `.claude/skills/` and `.codex/skills/`. Its terminal UI also reads `.md` rules in `.grok/rules/` and `.claude/rules/`, and `.md` and `.mdc` rules directly in `.cursor/rules/` but not its subfolders. Type config and a clear README help its codebase search but aren't the docs-cited signal.",
        sources: [
            "https://docs.grok.com/build/agents-window/rules",
            "https://docs.grok.com/build/agents-window/skills",
            "https://docs.grok.com/build/features/project-rules",
            "https://docs.grok.com/build/agents-window/help/customization/rules",
        ],
        weights: {
            ci: 0.4,
            size: 0.4,
            tests: 0.7,
            linter: 0.8,
            readme: 1.0,
            dev_env: 0.5,
            gemini_md: 0,
            license: 0.3,
            aider_conf: 0,
            agents_md: 1.0,
            agent_skills: 0.4,
            pre_commit: 0.3,
            type_config: 1.0,
            contributing: 0.3,
            cursor_rules: 1.0,
            deps_manifest: 0.8,
            openhands_setup: 0,
        },
    },
    {
        id: "devin",
        label: "Devin",
        rationale: "Works in a Linux virtual machine booted from a snapshot that already has the repo cloned and its tools, dependencies, environment variables and secrets set up, then installs, lints, builds and tests like any developer, per Cognition's environment docs; a committed `.devin/blueprint.yaml` defines that environment. CI config files alone aren't what the docs ask for — a runnable dev environment is. Reads AGENTS.md before it starts coding, up to 64 KiB of each file automatically, per its AGENTS.md docs. Pulls Cursor rule files into its Knowledge and discovers skills in `.agents/skills/` and nine other skill folders, such as `.devin/skills/` and `.claude/skills/`.",
        sources: [
            "https://docs.devin.ai/onboard-devin/environment",
            "https://docs.devin.ai/onboard-devin/environment/blueprint-reference",
            "https://docs.devin.ai/onboard-devin/agents-md",
            "https://docs.devin.ai/onboard-devin/knowledge-onboarding",
            "https://docs.devin.ai/product-guides/skills",
        ],
        weights: {
            ci: 0.7,
            size: 0.6,
            tests: 0.9,
            linter: 0.5,
            readme: 0.7,
            dev_env: 1.0,
            license: 0.3,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 0.9,
            agent_skills: 0.4,
            cursor_rules: 0.3,
            pre_commit: 0.5,
            type_config: 0.5,
            contributing: 0.5,
            deps_manifest: 0.9,
            openhands_setup: 0,
        },
    },
    {
        id: "gpt-5-codex",
        label: "Codex",
        rationale: "Reads AGENTS.md before doing any work per OpenAI's Codex docs: one per directory from the repo root down to the working directory, where AGENTS.override.md replaces AGENTS.md, up to 32 KiB combined; it doesn't read CLAUDE.md. Skills load from `.agents/skills/`.",
        sources: [
            "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
            "https://learn.chatgpt.com/docs/build-skills",
        ],
        weights: {
            ci: 0.7,
            size: 0.5,
            tests: 0.8,
            linter: 0.6,
            readme: 0.8,
            dev_env: 0.7,
            license: 0.3,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 0.9,
            agent_skills: 0.4,
            cursor_rules: 0,
            pre_commit: 0.4,
            type_config: 0.7,
            contributing: 0.4,
            deps_manifest: 0.7,
            openhands_setup: 0,
        },
    },
    {
        id: "kimi-cli",
        label: "Kimi Code CLI",
        rationale: "Reads AGENTS.md as its native instruction surface (root or `.kimi-code/AGENTS.md`) per Moonshot's Kimi Code docs, and `/init` generates one. Its docs name no CLAUDE.md fallback, so only AGENTS.md counts for it. Skills load from `.agents/skills/` or `.kimi-code/skills/`. Runs shell commands step-by-step under approval modes rather than in a sandbox VM, and can dispatch sub-agents such as `explore` with isolated contexts, though since 2.3.2 only when asked (a prompt, AGENTS.md, a skill or a multi-agent mode).",
        sources: [
            "https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/customization/agents.md",
            "https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/reference/slash-commands.md",
            "https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/customization/skills.md",
            "https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/release-notes/changelog.md",
        ],
        weights: {
            ci: 0.4,
            size: 0.5,
            tests: 0.9,
            readme: 0.7,
            linter: 0.6,
            dev_env: 0.7,
            license: 0.3,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 1.0,
            agent_skills: 0.4,
            cursor_rules: 0,
            pre_commit: 0.4,
            type_config: 0.6,
            contributing: 0.4,
            deps_manifest: 0.7,
            openhands_setup: 0,
        },
    },
    {
        id: "gemini-cli",
        label: "Gemini CLI",
        rationale: "Loads `GEMINI.md` from the global file and from the workspace and its parent directories and sends it with every prompt, per Gemini CLI's docs; one in a subdirectory loads when a tool first touches that directory. AGENTS.md is read only when listed in the `context.fileName` setting, and CLAUDE.md not at all. Skills load from `.agents/skills/` or `.gemini/skills/`. Since June 18, 2026 free and Google One users get Antigravity CLI instead, which reads GEMINI.md and AGENTS.md alike.",
        sources: [
            "https://geminicli.com/docs/cli/gemini-md/",
            "https://geminicli.com/docs/cli/skills/",
            "https://antigravity.google/docs/cli/gcli-migration",
        ],
        weights: {
            ci: 0.6,
            size: 0.5,
            tests: 0.9,
            linter: 0.7,
            readme: 0.9,
            dev_env: 0.7,
            license: 0.3,
            aider_conf: 0,
            agents_md: 0.7,
            agent_skills: 0.4,
            gemini_md: 1.0,
            cursor_rules: 0,
            pre_commit: 0.4,
            type_config: 0.9,
            contributing: 0.4,
            deps_manifest: 0.8,
            openhands_setup: 0,
        },
    },
    {
        id: "aider",
        label: "Aider",
        rationale: "Auto-lints on every edit by default, and runs the test command after edits once both `test-cmd` and `auto-test` are set (per Aider's lint/test docs). It doesn't natively read AGENTS.md or CONVENTIONS.md — those load only when wired via `.aider.conf.yml`'s `read:` — so the config file, a green linter, and a declared test command are what translate into successful commits.",
        sources: ["https://aider.chat/docs/usage/lint-test.html", "https://aider.chat/docs/config/aider_conf.html"],
        weights: {
            ci: 0.3,
            size: 0.4,
            tests: 1.0,
            linter: 1.0,
            readme: 0.6,
            dev_env: 0.5,
            license: 0.2,
            gemini_md: 0,
            agents_md: 0.3,
            agent_skills: 0,
            aider_conf: 1.0,
            cursor_rules: 0,
            pre_commit: 0.3,
            type_config: 0.5,
            contributing: 0.3,
            deps_manifest: 0.7,
            openhands_setup: 0,
        },
    },
    {
        id: "openhands",
        label: "OpenHands",
        rationale: "Runs `.openhands/setup.sh` before the first turn on OpenHands Enterprise, and by hand elsewhere, per OpenHands' repo-customization docs; its backend runs on the user's machine by default, or in Docker, a VM or OpenHands Cloud. A root AGENTS.md goes into its system prompt in full; skills live in `.agents/skills/`, with the legacy `.openhands/skills/` and `.openhands/microagents/` still loaded.",
        sources: [
            "https://docs.openhands.dev/openhands/usage/customization/repository",
            "https://docs.openhands.dev/overview/skills",
            "https://docs.openhands.dev/openhands/usage/agent-canvas/overview",
        ],
        weights: {
            ci: 1.0,
            size: 0.7,
            tests: 0.9,
            linter: 0.6,
            readme: 0.7,
            dev_env: 1.0,
            license: 0.4,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 0.5,
            agent_skills: 0.4,
            cursor_rules: 0,
            pre_commit: 0.6,
            type_config: 0.5,
            contributing: 0.7,
            deps_manifest: 1.0,
            openhands_setup: 1.0,
        },
    },
    {
        id: "pi",
        label: "Pi",
        rationale: "Minimal terminal coding harness. Loads `AGENTS.md` (or `CLAUDE.md`) from its agent directory, the working directory and its parent directories, per Pi's configuration docs, and skills from `.agents/skills/` or `.pi/skills/`. It has no built-in sandbox; isolation is left to a container the user runs it in.",
        sources: [
            "https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/configuration.md",
            "https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md",
            "https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/security.md",
        ],
        weights: {
            ci: 0.4,
            size: 0.5,
            tests: 0.9,
            linter: 0.8,
            readme: 0.7,
            dev_env: 0.6,
            license: 0.2,
            gemini_md: 0,
            aider_conf: 0,
            agents_md: 1.0,
            agent_skills: 0.4,
            cursor_rules: 0,
            pre_commit: 0.4,
            type_config: 0.6,
            contributing: 0.3,
            deps_manifest: 0.7,
            openhands_setup: 0,
        },
    },
];


/***/ }),

/***/ 459:
/***/ ((__unused_webpack_module, exports) => {

"use strict";

Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.plain = plain;
exports.safeJson = safeJson;
// Cc covers ESC and the C1 codes (U+009B alone starts an escape sequence); bidi controls and
// line separators can reorder or split what the reader sees.
const UNSAFE = /[\p{Cc}\p{Bidi_Control}\u2028\u2029]/gu;
function plain(text) {
    return text.replace(UNSAFE, "?");
}
// JSON.stringify leaves DEL, C1 and bidi controls raw. Escaped, they parse to the same string.
function safeJson(value) {
    return JSON.stringify(value, null, 2).replace(UNSAFE, (c) => c === "\n" ? c : `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}


/***/ }),

/***/ 24:
/***/ ((module) => {

"use strict";
module.exports = require("node:fs");

/***/ }),

/***/ 760:
/***/ ((module) => {

"use strict";
module.exports = require("node:path");

/***/ }),

/***/ 708:
/***/ ((module) => {

"use strict";
module.exports = require("node:process");

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __nccwpck_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		var threw = true;
/******/ 		try {
/******/ 			__webpack_modules__[moduleId].call(module.exports, module, module.exports, __nccwpck_require__);
/******/ 			threw = false;
/******/ 		} finally {
/******/ 			if(threw) delete __webpack_module_cache__[moduleId];
/******/ 		}
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat */
/******/ 	
/******/ 	if (typeof __nccwpck_require__ !== 'undefined') __nccwpck_require__.ab = __dirname + "/";
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// This entry need to be wrapped in an IIFE because it need to be in strict mode.
(() => {
"use strict";
var exports = __webpack_exports__;

Object.defineProperty(exports, "__esModule", ({ value: true }));
const node_fs_1 = __nccwpck_require__(24);
const node_path_1 = __nccwpck_require__(760);
const node_process_1 = __nccwpck_require__(708);
const args_1 = __nccwpck_require__(970);
const format_1 = __nccwpck_require__(264);
const report_1 = __nccwpck_require__(665);
const scorer_1 = __nccwpck_require__(789);
const terminal_1 = __nccwpck_require__(459);
const PROJECT_ROOT_MARKERS = [
    ".git",
    "go.mod",
    "Gemfile",
    "AGENTS.md",
    "CLAUDE.md",
    "README.md",
    "readme.md",
    "Cargo.toml",
    "package.json",
    "pyproject.toml",
];
function buildWarnings(target) {
    const hasMarker = PROJECT_ROOT_MARKERS.some((m) => (0, node_fs_1.existsSync)((0, node_path_1.join)(target, m)));
    if (hasMarker) {
        return [];
    }
    return [
        `${target} doesn't look like a project root (no package.json, README.md, AGENTS.md, .git, or other project marker found at this path). The score will be low. Run from your project root, or pass the project root path explicitly.`,
    ];
}
const KNOWN_FLAGS = new Set(["--summary", "--json", "--report", "--help", "-h"]);
// Not 1: Node exits 1 on a crash, and CI should be able to tell the two apart.
const EXIT_BELOW_MIN = 3;
const EXIT_USAGE = 2;
const USAGE = [
    "Usage: npx agent-friendly-code [path] [options]",
    "       node <skill-dir>/dist/index.js [path] [options]",
    "",
    "Scores the repo at <path> (default: cwd) for nine AI coding agents.",
    "Reads files only: no network, no writes.",
    "",
    "  --report         readable report (the default in a terminal)",
    "  --json           JSON output (the default when piped or run by a script)",
    "  --summary        one-line summary (for SessionStart hooks)",
    "  --min-score <n>  exit 3 when the overall score is below <n> (0-100)",
    "  -h, --help       print this help",
    "",
    "Exit codes: 0 scored, 2 bad arguments, 3 below --min-score.",
    "",
].join("\n");
function fail(message) {
    node_process_1.stderr.write(`agent-friendly: ${(0, terminal_1.plain)(message)}\n\n${USAGE}`);
    (0, node_process_1.exit)(EXIT_USAGE);
}
function main() {
    const { flags, positional, minScore: rawMinScore } = (0, args_1.parseArgs)(node_process_1.argv.slice(2));
    if (flags.has("--help") || flags.has("-h")) {
        node_process_1.stdout.write(USAGE);
        (0, node_process_1.exit)(0);
    }
    // A mistyped `--summary` would otherwise print JSON into a hook that expects one line.
    const unknown = [...flags].filter((f) => !KNOWN_FLAGS.has(f));
    if (unknown.length > 0) {
        fail(`unknown option ${unknown.join(", ")}`);
    }
    if (positional.length > 1) {
        fail(`expected one path, got ${positional.length}`);
    }
    const minScore = rawMinScore === undefined ? undefined : (0, args_1.parseMinScore)(rawMinScore);
    if (rawMinScore !== undefined && minScore === undefined) {
        fail(`--min-score needs a number from 0 to 100, got "${rawMinScore}"`);
    }
    const target = (0, node_path_1.resolve)(positional[0] ?? process.cwd());
    if (!(0, node_fs_1.existsSync)(target) || !(0, node_fs_1.statSync)(target).isDirectory()) {
        node_process_1.stderr.write(`agent-friendly: not a directory: ${(0, terminal_1.plain)(target)}\n`);
        (0, node_process_1.exit)(EXIT_USAGE);
    }
    const score = (0, scorer_1.scoreRepo)(target);
    const warnings = buildWarnings(target);
    const topModel = (0, format_1.bestModel)(score.modelScores);
    const improvements = topModel ? (0, scorer_1.topImprovements)(topModel.modelId, score.signals) : [];
    const summary = flags.has("--summary");
    const report = !summary && !flags.has("--json") && (flags.has("--report") || node_process_1.stdout.isTTY);
    if (summary || report) {
        for (const w of warnings) {
            node_process_1.stderr.write(`agent-friendly: ${(0, terminal_1.plain)(w)}\n`);
        }
    }
    if (summary) {
        node_process_1.stdout.write((0, format_1.formatSummary)(score));
    }
    else if (report) {
        const color = Boolean(node_process_1.stdout.isTTY) && !node_process_1.env.NO_COLOR && node_process_1.env.TERM !== "dumb";
        node_process_1.stdout.write((0, report_1.formatReport)(score, improvements, { target, color }));
    }
    else {
        node_process_1.stdout.write(`${(0, terminal_1.safeJson)({ ...score, topImprovements: improvements, warnings })}\n`);
    }
    if (minScore !== undefined && score.overall < minScore) {
        node_process_1.stderr.write(`agent-friendly: overall score ${score.overall} is below --min-score ${minScore}\n`);
        // Not exit(): it can cut off stdout still being written to a pipe.
        process.exitCode = EXIT_BELOW_MIN;
    }
}
main();

})();

module.exports = __webpack_exports__;
/******/ })()
;
//# sourceMappingURL=index.js.map