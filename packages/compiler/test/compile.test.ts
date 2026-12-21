import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, SpanMapFeature, SpanMapKind } from "../dist/index.js";

test("finds top-level classes", () => {
  assert.deepEqual(compile(".a { color: red; } .b { x: 1; }").names, ["a", "b"]);
});

test("keeps first-appearance order", () => {
  assert.deepEqual(compile(".z { x: 1; } .a { y: 2; }").names, ["z", "a"]);
});

test("dedupes repeated class names", () => {
  const { names, code } = compile(".a { color: red; } .a:hover { color: blue; }");
  assert.deepEqual(names, ["a"]);
  // two occurrences in the template both get ${h}
  assert.equal((code.match(/a_\$\{h\}/g) ?? []).length, 2);
});

test("finds nested classes", () => {
  assert.deepEqual(compile(".card { .title { color: green; } }").names, ["card", "title"]);
});

test("preserves & verbatim", () => {
  assert.match(compile(".card { &:hover { color: red; } }").code, /&:hover/);
});

test("preserves var() verbatim", () => {
  assert.match(compile(".a { color: var(--c, red); }").code, /var\(--c, red\)/);
});

test("all classes share the file content hash", () => {
  const src = ".a { x: 1; } .b { y: 2; }";
  const { code, hash } = compile(src);
  assert.ok(code.includes(`"a_${hash}"`));
  assert.ok(code.includes(`"b_${hash}"`));
});

test("hash changes when content changes", () => {
  assert.notEqual(compile(".a { color: red; }").hash, compile(".a { color: blue; }").hash);
});

test("hash is stable for identical content", () => {
  assert.equal(compile(".a { color: red; }").hash, compile(".a { color: red; }").hash);
});

test("selectors keep the leading dot", () => {
  assert.match(compile(".a { color: red; }").code, /\.a_\$\{h\}/);
});

test("generated code declares the expected exports", () => {
  const { code } = compile(".a { x: 1; }");
  assert.match(code, /export const css/);
  assert.match(code, /export const classes/);
  assert.match(code, /export function override/);
  assert.match(code, /export type ClassName = keyof typeof classes;/);
});

test("no classes still yields a valid module", () => {
  const { code, names } = compile("@media (min-width: 0) { * { color: red; } }");
  assert.deepEqual(names, []);
  assert.match(code, /export type ClassName = keyof typeof classes;/);
  assert.match(code, /classes = \{\s*\} as const/);
});

test("span mappings point from virtual class keys back to CSS class names", () => {
  const source = ".button { color: red; }\n.icon { width: 16px; }";
  const { code, spanMappings } = compile(source);
  assert.equal(spanMappings.length, 2);

  for (const [
    virtualStart,
    virtualLength,
    originalStart,
    originalLength,
    kind,
    features,
  ] of spanMappings) {
    assert.equal(kind, SpanMapKind.Alias);
    assert.equal(
      features,
      SpanMapFeature.Definition | SpanMapFeature.References | SpanMapFeature.DocumentHighlights,
    );
    assert.equal(
      source.slice(originalStart, originalStart + originalLength),
      code.slice(virtualStart, virtualStart + virtualLength),
    );
  }

  const names = spanMappings.map(([virtualStart, virtualLength, ...rest]) => ({
    virtual: code.slice(virtualStart, virtualStart + virtualLength),
    originalStart: rest[0],
  }));
  assert.deepEqual(names, [
    { virtual: "button", originalStart: 1 },
    { virtual: "icon", originalStart: 25 },
  ]);
});

test("quoted class names map the key contents rather than the quotes", () => {
  const source = ".my-btn { color: red; }";
  const { code, spanMappings } = compile(source);
  assert.equal(spanMappings.length, 1);
  const [virtualStart, virtualLength, originalStart, originalLength] = spanMappings[0]!;
  assert.equal(code.slice(virtualStart - 1, virtualStart + virtualLength + 1), '"my-btn"');
  assert.equal(source.slice(originalStart, originalStart + originalLength), "my-btn");
});

test("duplicate CSS classes only map their first occurrence", () => {
  const source = ".a { color: red; } .a:hover { color: blue; }";
  const { spanMappings } = compile(source);
  assert.equal(spanMappings.length, 1);
  assert.equal(spanMappings[0]![2], 1);
});

test("js format emits plain JavaScript", () => {
  const { code } = compile(".a { x: 1; }", { format: "js" });
  assert.doesNotMatch(code, /\btype\b/);
  assert.doesNotMatch(code, /as const/);
  assert.match(code, /export function override\(patch\)/);
});
