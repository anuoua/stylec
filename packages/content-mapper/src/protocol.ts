import type { SpanMapSegment } from "@stylec/compiler";

export { SpanMapKind, SpanMapFeature } from "@stylec/compiler";
export type { SpanMapSegment } from "@stylec/compiler";

export type PositionEncoding = "utf-8" | "utf-16";

export interface InitializeParams {
  /** The position encodings supported by TypeScript. The mapper must choose one of these encodings. */
  positionEncodings: PositionEncoding[];
  /** BCP 47 locale requested for diagnostics. */
  locale?: string;
}

export interface InitializeResult {
  /** The position encoding the mapper will use for all span mapping positions and diagnostic positions. */
  positionEncoding: PositionEncoding;
  /** The source identifier displayed for mapper-produced diagnostics. */
  diagnosticSource: string;
}

export interface OpenProjectParams {
  /** Absolute tsconfig path, or an empty string for a project without a config file. */
  configFileName: string;
  /** Opaque process-local handle assigned by TypeScript. */
  projectHandle: string;
  /** Object from the contentMappers entry, when specified. */
  options?: Record<string, unknown>;
  /** The project's effective compiler options. */
  compilerOptions?: Record<string, unknown>;
}

export interface OptionDiagnostic {
  /** Property names and nonnegative array indexes relative to the mapper entry's options object. */
  path: (string | number)[];
  messageText: string;
  code: number;
}

export interface OpenProjectResult {
  /** Diagnostics for invalid values in this mapper's contentMappers options object. */
  optionDiagnostics?: OptionDiagnostic[];
}

export interface TransformParams {
  fileName: string;
  /** Original content of the file to be transformed. */
  content: string;
  /** Project handle supplied in openProject. */
  projectHandle: string;
}

export interface MappedOutput {
  /** Valid JS, JSX, TS, TSX, or JSON text that TypeScript can parse. */
  text: string;
  /** The virtual file extension that determines how TypeScript parses this output. */
  extension: ".js" | ".jsx" | ".mjs" | ".cjs" | ".ts" | ".tsx" | ".mts" | ".cts" | ".json";
  /** Mappings between the original and transformed content. */
  mappings?: SpanMapping[];
}

/** `[virtualStart, virtualLength, originalStart, originalLength, kind, features?]` */
export type SpanMapping = SpanMapSegment;

export interface TransformResult extends MappedOutput {
  /** Parse errors in the original content. */
  diagnostics?: MapperDiagnostic[];
}

export interface CloseProjectParams {
  /** Project handle supplied in openProject. */
  projectHandle: string;
}

/** Start and length are in the specified `positionEncoding`. */
export interface MapperDiagnostic {
  messageText: string;
  start: number;
  length: number;
  code: number;
}
