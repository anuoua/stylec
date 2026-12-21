# stylec

Compile-time CSS-in-JS for `.stylec.css` files. Write normal CSS, import it directly from TypeScript, and get hashed class names, the raw CSS string, and a typed `override()` for scoped variants. There is **no injection logic** — injecting the CSS into the DOM is the framework's job.

TypeScript 7.1 content mappers provide types and language features for `.stylec.css` imports without generating `.stylec.ts` files. `@stylec/vite` compiles the same files to JavaScript in memory for the runtime.

## Install

```sh
pnpm add @stylec/content-mapper
pnpm add -D @stylec/vite
```

`@stylec/content-mapper` contains both the TypeScript content mapper and the runtime used by generated modules (`@stylec/content-mapper/runtime`).

## TypeScript

Add the content mapper to `tsconfig.json`:

```json
{
  "contentMappers": [
    {
      "package": "@stylec/content-mapper"
    }
  ]
}
```

Type-check with `--runExternalCode` (required for content mappers):

```sh
tsc --noEmit --runExternalCode
```

The mapper support requires TypeScript 7.1 or newer. In VS Code, install the [TypeScript 7 extension](https://marketplace.visualstudio.com/items?itemName=TypeScriptTeam.native-preview), enable TypeScript 7, trust the workspace, and allow content mappers.

## Vite

```ts
import { defineConfig } from "vite";
import stylec from "@stylec/vite";

export default defineConfig({
  plugins: [stylec()],
});
```

`.stylec.css` files are compiled on demand and kept in memory. Editing one invalidates its virtual module for HMR; no sibling files are written. Import the `.stylec.css` file directly and inject the exported `css` string into the DOM yourself:

```ts
import { css, classes } from "./Button.stylec.css";
// insert `css` into the DOM yourself — stylec does no injection

<button className={classes.button} />;
```

`Button.stylec.css` (normal CSS — nesting, `&`, `var()` all work):

```css
.button {
  color: var(--btn-color, red);
}
.button:hover {
  color: blue;
}
```

The virtual module exports:

```ts
export const cssHash = "<hash>";
export const css = ".button_<hash>:hover{color:blue}...";
export const classes = { button: "button_<hash>" } as const;
export type ClassName = keyof typeof classes;
export function override(patch: Partial<Record<ClassName, CSSProperties>>): {
  css: string;
  classes: { [K in keyof typeof classes]: string };
  cssHash: string;
};
```

## Usage

### override

Use `override()` to generate a variant stylesheet and inject it **in place of** the original `css`.

```ts
import { override } from "./Button.stylec.css";

const { css, classes } = override({ button: { color: "green" } });
// inject `css`, then use the variant's `classes`
<button className={classes.button} />;
```

### cssHash

`cssHash` is the raw hash behind the class names — `classes.x` equals `"x_" + cssHash`, and `override()` returns its own `cssHash` for the variant. It exists as an escape hatch: `override` only emits simple `.name_hash{…}` rules, so when a complex selector buries a hashed class somewhere it can't reach (e.g. `.parent .button .child`), you can rebuild the selector yourself:

```ts
import { cssHash, classes, override } from "./Button.stylec.css";

const overrideGreen = override({ button: { color: "green" } });
// override can't override `.parent .button .child`

const green = `.parent .button_${cssHash} .child { color: green; }`;
// insert `extra` into the DOM
```

### Global theming

Use CSS custom properties in the CSS and set them upstream — no special API:

```css
.button {
  color: var(--btn-color, red);
}
```

## License

[MIT](./LICENSE) © [anuoua](https://github.com/anuoua)
