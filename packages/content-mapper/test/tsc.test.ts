import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const packageRoot = resolve(import.meta.dirname, "..");
const tsc = join(packageRoot, "node_modules", ".bin", "tsc");
const tmp = join(import.meta.dirname, "__tsc_fixture__");

function runTsc(): { status: number | null; output: string } {
  const result = spawnSync(tsc, ["-p", "tsconfig.json", "--noEmit", "--runExternalCode"], {
    cwd: tmp,
    encoding: "utf8",
    timeout: 60_000,
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}${result.error ? String(result.error) : ""}`,
  };
}

function writeProjectCss(css: string): void {
  writeFileSync(join(tmp, "Button.stylec.css"), css);
}

before(() => {
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(join(tmp, "node_modules", "@stylec"), { recursive: true });
  symlinkSync(packageRoot, join(tmp, "node_modules", "@stylec", "content-mapper"), "dir");

  writeFileSync(
    join(tmp, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          noEmit: true,
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "Bundler",
        },
        include: ["index.ts", "Button.stylec.css"],
        contentMappers: [{ package: "@stylec/content-mapper" }],
      },
      null,
      2,
    ),
  );

  writeFileSync(
    join(tmp, "index.ts"),
    `import { css, classes, override, type ClassName } from "./Button.stylec.css";

export const value: string = classes.button;
export const names: ClassName[] = ["button", "icon"];
const variant = override({ button: { color: "green" } });
export const variantValue: string = variant.classes.button;
export const stylesheet: string = css;
`,
  );

  writeProjectCss(".button { color: red; } .icon { width: 16px; }");
});

after(() => rmSync(tmp, { recursive: true, force: true }));

test("tsc type-checks imports from .stylec.css through the content mapper", () => {
  writeProjectCss(".button { color: red; } .icon { width: 16px; }");
  const result = runTsc();
  assert.equal(result.status, 0, result.output);
});

test("tsc reports type errors for invalid class names", () => {
  writeProjectCss(".button { color: red; }");
  writeFileSync(
    join(tmp, "index.ts"),
    `import { classes } from "./Button.stylec.css";\nexport const value: number = classes.button;\n`,
  );
  const result = runTsc();
  writeFileSync(
    join(tmp, "index.ts"),
    `import { css, classes, override, type ClassName } from "./Button.stylec.css";

export const value: string = classes.button;
export const names: ClassName[] = ["button", "icon"];
const variant = override({ button: { color: "green" } });
export const variantValue: string = variant.classes.button;
export const stylesheet: string = css;
`,
  );
  assert.notEqual(result.status, 0);
  assert.match(result.output, /index\.ts.*TS2322/);
});

test("tsc surfaces CSS syntax errors as stylec diagnostics", () => {
  writeProjectCss(".button { color: red;");
  const result = runTsc();
  writeProjectCss(".button { color: red; } .icon { width: 16px; }");
  assert.notEqual(result.status, 0);
  assert.match(result.output, /Button\.stylec\.css/);
  assert.match(result.output, /CSS syntax error/);
});
