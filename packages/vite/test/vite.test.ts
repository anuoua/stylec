import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "vite";
import { isStylecFile, stylec, virtualId } from "../dist/index.js";

const tmp = join(import.meta.dirname, "__vite_fixture__");

beforeEach(() => {
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
});

after(() => rmSync(tmp, { recursive: true, force: true }));

test("recognizes and maps .stylec.css files to virtual JS ids", () => {
  assert.equal(isStylecFile("/src/Button.stylec.css"), true);
  assert.equal(isStylecFile("/src/Button.css"), false);
  assert.equal(virtualId("/src/Button.stylec.css"), "\0stylec:/src/Button.stylec.css.js");
});

test("resolveId resolves relative .stylec.css imports to a virtual JS module", async () => {
  const plugin = stylec();
  const resolveId = plugin.resolveId as (
    this: {
      resolve: (source: string, importer: string | undefined, options: object) => Promise<null>;
    },
    source: string,
    importer: string | undefined,
  ) => Promise<string | null>;

  const result = await resolveId.call(
    { resolve: async () => null },
    "./Button.stylec.css",
    "/src/App.ts",
  );
  assert.equal(result, virtualId("/src/Button.stylec.css"));
});

test("resolveId ignores queries and non-stylec imports", async () => {
  const plugin = stylec();
  const resolveId = plugin.resolveId as (
    this: { resolve: () => Promise<null> },
    source: string,
    importer: string | undefined,
  ) => Promise<string | null>;
  const context = { resolve: async () => null };

  assert.equal(await resolveId.call(context, "./Button.stylec.css?raw", "/src/App.ts"), null);
  assert.equal(await resolveId.call(context, "./Button.css", "/src/App.ts"), null);
});

test("load compiles .stylec.css to plain JS in memory and watches the source", () => {
  const css = join(tmp, "Button.stylec.css");
  writeFileSync(css, ".button { color: red; }");

  const plugin = stylec();
  const watched: string[] = [];
  const load = plugin.load as (
    this: { addWatchFile: (file: string) => void },
    id: string,
  ) => { code: string; map: null } | null;

  const result = load.call({ addWatchFile: (file) => watched.push(file) }, virtualId(css));
  assert.ok(result);
  assert.deepEqual(watched, [css]);
  assert.equal(result.map, null);
  assert.match(result.code, /export const classes = \{/);
  assert.match(result.code, /button: "button_/);
  assert.doesNotMatch(result.code, /as const/);
  assert.doesNotMatch(result.code, /type CSSProperties/);
  assert.equal(load.call({ addWatchFile() {} }, css), null);
});

test("handleHotUpdate invalidates the virtual module", () => {
  const css = join(tmp, "Button.stylec.css");
  writeFileSync(css, ".button { color: red; }");

  const invalidated: unknown[] = [];
  const module = { id: virtualId(css) };
  const plugin = stylec();
  const result = (plugin.handleHotUpdate as (ctx: unknown) => unknown[] | undefined)({
    file: css,
    server: {
      moduleGraph: {
        getModuleById: (id: string) => (id === module.id ? module : undefined),
        invalidateModule: (m: unknown) => invalidated.push(m),
      },
    },
  });
  assert.deepEqual(result, [module]);
  assert.deepEqual(invalidated, [module]);
});

test("Vite build bundles .stylec.css imports without emitting .stylec.ts", async () => {
  const css = join(tmp, "Button.stylec.css");
  const entry = join(tmp, "entry.ts");
  writeFileSync(css, ".button { color: red; } .icon { width: 16px; }");
  writeFileSync(
    entry,
    `import { css, classes, override } from "./Button.stylec.css";
export const stylesheet = css;
export const button = classes.button;
export const variant = override({ button: { color: "green" } });`,
  );

  const result = await build({
    root: tmp,
    configFile: false,
    logLevel: "silent",
    plugins: [stylec()],
    build: {
      write: false,
      minify: false,
      lib: {
        entry,
        formats: ["es"],
        fileName: "bundle",
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  const chunks = outputs.flatMap((output) =>
    "output" in output ? output.output.filter((item) => item.type === "chunk") : [],
  );
  assert.equal(chunks.length, 1);
  const code = chunks[0].code;
  assert.match(code, /button_/);
  assert.match(code, /export/);
});
