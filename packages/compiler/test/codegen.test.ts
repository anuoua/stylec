import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { generate, HASH_PLACEHOLDER, SpanMapKind } from "../dist/index.js";
import { __hash } from "../dist/hash.js";

const P = HASH_PLACEHOLDER;

function ci(...names: string[]): { name: string; offset: number }[] {
  return names.map((name, index) => ({ name, offset: index }));
}

test("hash equals the content hash of the source", () => {
  const source = ".a { x: 1; }";
  const r = generate({ templateBody: "x" + P, classes: ci("a"), source });
  assert.equal(r.hash, __hash(source));
});

test("generate is deterministic", () => {
  const a = generate({
    templateBody: ".a_" + P + "{}",
    classes: ci("a"),
    source: "x",
  });
  const b = generate({
    templateBody: ".a_" + P + "{}",
    classes: ci("a"),
    source: "x",
  });
  assert.equal(a.code, b.code);
  assert.equal(a.hash, b.hash);
  assert.deepEqual(a.spanMappings, b.spanMappings);
});

test("each placeholder becomes one ${h} interpolation", () => {
  const body = ".a_" + P + "{x:1}.b_" + P + "{y:2}.a_" + P + "{}";
  const { code } = generate({
    templateBody: body,
    classes: ci("a", "b"),
    source: "s",
  });
  assert.equal((code.match(/\$\{h\}/g) ?? []).length, 3);
});

test("classes object bakes the hash into each name", () => {
  const source = ".a{}.b{}";
  const { code, hash } = generate({
    templateBody: "x",
    classes: ci("a", "b"),
    source,
  });
  assert.ok(code.includes(`  a: "a_${hash}",`));
  assert.ok(code.includes(`  b: "b_${hash}",`));
});

test("emits classes in first-appearance order and ClassName as keyof typeof classes", () => {
  const { code } = generate({
    templateBody: "x",
    classes: ci("card", "title"),
    source: "s",
  });
  assert.match(code, /export type ClassName = keyof typeof classes;/);
  assert.ok(code.indexOf("card") < code.indexOf("title"));
});

test("empty classes -> no hashed entries, ClassName still keyof-derived", () => {
  const { code } = generate({
    templateBody: "x" + P,
    classes: [],
    source: "s",
  });
  assert.match(code, /export type ClassName = keyof typeof classes;/);
  assert.match(code, /classes = \{\s*\} as const/);
  assert.match(
    code,
    /return __override\(Object\.keys\(classes\) as ClassName\[\], _tmpl, cssHash, patch\) as \{\n\s+css: string;\n\s+classes: \{ \[K in keyof typeof classes\]: string \};\n\s+cssHash: string;\n\s+\};/,
  );
});

test("override derives names from classes and delegates to the runtime helper", () => {
  const { code } = generate({
    templateBody: "x",
    classes: ci("a", "b"),
    source: "s",
  });
  assert.match(
    code,
    /import \{ __override, type CSSProperties \} from "@stylec\/content-mapper\/runtime";/,
  );
  assert.match(
    code,
    /return __override\(Object\.keys\(classes\) as ClassName\[\], _tmpl, cssHash, patch\) as \{\n\s+css: string;\n\s+classes: \{ \[K in keyof typeof classes\]: string \};\n\s+cssHash: string;\n\s+\};/,
  );
});

test("non-identifier name stays a quoted key in classes", () => {
  const { code } = generate({
    templateBody: "x",
    classes: ci("my-btn"),
    source: "s",
  });
  assert.ok(code.includes('"my-btn": "my-btn_'));
  assert.ok(!code.includes('patch["my-btn"]'));
  assert.ok(!code.includes('"my-btn",'));
});

test("span mappings map class keys to their CSS offsets", () => {
  const source = ".button{}.icon{}";
  const classes = [
    { name: "button", offset: 1 },
    { name: "icon", offset: 10 },
  ];
  const { code, spanMappings } = generate({
    templateBody: "x" + P,
    classes,
    source,
  });
  assert.equal(spanMappings.length, 2);
  for (const [vs, vl, os, ol, kind] of spanMappings) {
    assert.equal(kind, SpanMapKind.Alias);
    assert.equal(code.slice(vs, vs + vl), source.slice(os, os + ol));
  }
  assert.equal(
    source.slice(spanMappings[0]![2], spanMappings[0]![2] + spanMappings[0]![3]),
    "button",
  );
  assert.equal(
    source.slice(spanMappings[1]![2], spanMappings[1]![2] + spanMappings[1]![3]),
    "icon",
  );
});

test("non-identifier names map the inner key text", () => {
  const { code, spanMappings } = generate({
    templateBody: "x" + P,
    classes: [{ name: "my-btn", offset: 1 }],
    source: ".my-btn{}",
  });
  assert.equal(spanMappings.length, 1);
  const [virtualStart, virtualLength, originalStart, originalLength] = spanMappings[0]!;
  assert.equal(code.slice(virtualStart, virtualStart + virtualLength), "my-btn");
  assert.equal(code.slice(virtualStart - 1, virtualStart), '"');
  assert.equal(originalStart, 1);
  assert.equal(originalLength, 6);
});

test("js format has no TypeScript-only syntax", () => {
  const { code } = generate({
    templateBody: "x" + P,
    classes: ci("a"),
    source: ".a{}",
    format: "js",
  });
  assert.match(code, /import \{ __override \} from "@stylec\/content-mapper\/runtime";/);
  assert.match(code, /export const classes = \{/);
  assert.match(code, /export function override\(patch\)/);
  assert.doesNotMatch(code, /type CSSProperties/);
  assert.doesNotMatch(code, /as const/);
});

async function loadGenerated(templateBody: string, names: string[], source: string) {
  const { code } = generate({ templateBody, classes: ci(...names), source });
  const file = join(import.meta.dirname, "__cg_fixture__.ts");
  writeFileSync(
    file,
    code.replace("@stylec/content-mapper/runtime", "../../content-mapper/dist/runtime.js"),
  );
  try {
    return await import(file + "?t=" + Date.now());
  } finally {
    unlinkSync(file);
  }
}

test("template body with ${, backtick and backslash is escaped and round-trips", async () => {
  const backtick = String.fromCharCode(96);
  const inner = backtick + "${y}" + "\\z";
  const body = ".a_" + P + '{content:"' + inner + '"}';
  const mod = await loadGenerated(body, ["a"], ".a{}");
  assert.ok(mod.css.includes(backtick), "backtick round-trips");
  assert.ok(mod.css.includes("${y}"), "${ round-trips");
  assert.ok(mod.css.includes("\\z"), "backslash round-trips");
});

test("override with empty patch returns _tmpl at a new hash", async () => {
  const mod = await loadGenerated(".a_" + P + "{x:1}", ["a"], ".a{x:1}");
  const v = mod.override({});
  assert.ok(v.css.includes("." + v.classes.a));
  assert.equal(v.css.includes("color:green"), false);
});
