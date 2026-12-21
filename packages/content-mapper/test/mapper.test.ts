import { test } from "node:test";
import assert from "node:assert/strict";
import { createMapper } from "../dist/index.js";

test("initialize reports utf-16 and the stylec diagnostic source", () => {
  const mapper = createMapper();
  const result = mapper.initialize({ positionEncodings: ["utf-8", "utf-16"] });
  assert.deepEqual(result, { positionEncoding: "utf-16", diagnosticSource: "stylec" });
});

test("transform produces a TypeScript module with span mappings", () => {
  const mapper = createMapper();
  mapper.openProject({
    configFileName: "/project/tsconfig.json",
    projectHandle: "p1",
    compilerOptions: {},
  });

  const content = ".button { color: red; } .icon { width: 16px; }";
  const result = mapper.transform({
    fileName: "/project/Button.stylec.css",
    content,
    projectHandle: "p1",
  });

  assert.equal(result.extension, ".ts");
  assert.equal(result.diagnostics, undefined);
  assert.match(result.text, /export const classes = \{/);
  assert.match(result.text, /button: "button_/);
  assert.equal(result.mappings?.length, 2);
  for (const [virtualStart, virtualLength, originalStart, originalLength] of result.mappings!) {
    assert.equal(
      result.text.slice(virtualStart, virtualStart + virtualLength),
      content.slice(originalStart, originalStart + originalLength),
    );
  }
});

test("transform reports CSS syntax errors and keeps the last valid module", () => {
  const mapper = createMapper();
  mapper.openProject({
    configFileName: "",
    projectHandle: "p1",
    compilerOptions: {},
  });

  const valid = mapper.transform({
    fileName: "/project/Button.stylec.css",
    content: ".button { color: red; }",
    projectHandle: "p1",
  });

  const broken = mapper.transform({
    fileName: "/project/Button.stylec.css",
    content: ".button { color: red;",
    projectHandle: "p1",
  });

  assert.equal(broken.text, valid.text);
  assert.deepEqual(broken.mappings, []);
  assert.equal(broken.diagnostics?.length, 1);
  assert.match(broken.diagnostics![0]!.messageText, /CSS syntax error/);
  assert.ok(broken.diagnostics![0]!.start >= 0);
});

test("transform without a previously valid module returns a valid empty module", () => {
  const mapper = createMapper();
  mapper.openProject({
    configFileName: "",
    projectHandle: "p1",
    compilerOptions: {},
  });

  const broken = mapper.transform({
    fileName: "/project/Broken.stylec.css",
    content: ".a {",
    projectHandle: "p1",
  });

  assert.equal(broken.extension, ".ts");
  assert.match(broken.text, /export const classes = \{\s*\} as const;/);
  assert.equal(broken.diagnostics?.length, 1);
});

test("closeProject clears per-project state", () => {
  const mapper = createMapper();
  mapper.openProject({
    configFileName: "",
    projectHandle: "p1",
    compilerOptions: {},
  });
  assert.equal(mapper.closeProject({ projectHandle: "p1" }), null);
  assert.equal(mapper.closeProject({ projectHandle: "missing" }), null);
});
