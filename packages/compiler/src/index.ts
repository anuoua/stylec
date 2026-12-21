import MagicString from "magic-string";
import { findClasses } from "./parse.js";
import { generate, HASH_PLACEHOLDER, type ClassInfo, type OutputFormat } from "./codegen.js";
import type { SpanMapSegment } from "./spanmap.js";

export interface CompileOptions {
  format?: OutputFormat;
}

export interface CompileResult {
  code: string;
  hash: string;
  names: string[];
  spanMappings: SpanMapSegment[];
}

export function compile(source: string, options?: CompileOptions): CompileResult {
  const { occurrences, names } = findClasses(source);

  const s = new MagicString(source);
  for (const occ of occurrences) {
    s.overwrite(occ.start, occ.end, `${occ.name}_${HASH_PLACEHOLDER}`);
  }
  const templateBody = s.toString();

  const seen = new Set<string>();
  const classes: ClassInfo[] = [];
  for (const occ of occurrences) {
    if (seen.has(occ.name)) continue;
    seen.add(occ.name);
    classes.push({
      name: occ.name,
      offset: occ.start,
    });
  }

  const { code, hash, spanMappings } = generate({
    templateBody,
    classes,
    source,
    format: options?.format,
  });

  return { code, hash, names, spanMappings };
}

export { generate, HASH_PLACEHOLDER } from "./codegen.js";
export { findClasses, lineColAt } from "./parse.js";
export { SpanMapKind, SpanMapFeature } from "./spanmap.js";
export type { ClassOccurrence, ParseResult } from "./parse.js";
export type { CodegenInput, CodegenResult, ClassInfo, OutputFormat } from "./codegen.js";
export type { SpanMapSegment } from "./spanmap.js";
