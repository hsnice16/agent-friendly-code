import type { LanguageGuide } from "../framework-guides/types";
import { CPP } from "./cpp";
import { CSHARP } from "./csharp";
import { DART } from "./dart";
import { GO } from "./go";
import { JAVA } from "./java";
import { JAVASCRIPT } from "./javascript";
import { KOTLIN } from "./kotlin";
import { PHP } from "./php";
import { PYTHON } from "./python";
import { RUBY } from "./ruby";
import { RUST } from "./rust";
import { SWIFT } from "./swift";
import { TYPESCRIPT } from "./typescript";

/** Keyed by language slug; a language page without one stays a list of examples. */
export const LANGUAGE_GUIDES: Record<string, LanguageGuide> = Object.fromEntries(
  [CPP, CSHARP, DART, GO, JAVA, JAVASCRIPT, KOTLIN, PHP, PYTHON, RUBY, RUST, SWIFT, TYPESCRIPT].map((g) => [g.slug, g]),
);
