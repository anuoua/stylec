/**
 * Relationship between positions in a virtual span and its original span.
 * Matches the TypeScript content mapper protocol.
 */
export const SpanMapKind = {
  /** Length-preserving segment whose interior positions map one-to-one. */
  Verbatim: 0,
  /** Segment mapped as a whole; interior positions clamp to its endpoints. */
  Atom: 1,
  /** Atom geometry whose virtual and original texts name the same logical entity. */
  Alias: 2,
} as const;

export type SpanMapKind = (typeof SpanMapKind)[keyof typeof SpanMapKind];

/** Language-service feature bitmask. */
export const SpanMapFeature = {
  None: 0,
  Hover: 1 << 0,
  SignatureHelp: 1 << 1,
  Completion: 1 << 2,
  Definition: 1 << 3,
  TypeDefinition: 1 << 4,
  Implementation: 1 << 5,
  References: 1 << 6,
  DocumentHighlights: 1 << 7,
  Rename: 1 << 8,
  CallHierarchy: 1 << 9,
  CodeActions: 1 << 10,
  Formatting: 1 << 11,
  InlayHints: 1 << 12,
  SemanticTokens: 1 << 13,
  FoldingRanges: 1 << 14,
  SelectionRanges: 1 << 15,
  LinkedEditing: 1 << 16,
  AutoInsert: 1 << 17,
  DocumentSymbols: 1 << 18,
  CodeLens: 1 << 19,
  /** Enables every language service feature. This is the default when `features` is omitted. */
  All: (1 << 20) - 1,
} as const;

export type SpanMapFeature = number;

/** `[virtualStart, virtualLength, originalStart, originalLength, kind, features?]` */
export type SpanMapSegment = [
  virtualStart: number,
  virtualLength: number,
  originalStart: number,
  originalLength: number,
  kind: SpanMapKind,
  features?: SpanMapFeature,
];
