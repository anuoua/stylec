# @stylec/content-mapper

TypeScript 7.1 content mapper for `.stylec.css` files.

It maps each `.stylec.css` file to a virtual TypeScript module that exports `css`, `classes`, `cssHash`, `override`, and `ClassName`, and maps class keys back to their original CSS source locations for go-to-definition and find references.

The package also ships the runtime helpers used by generated modules:

```ts
import { __override, __hash, type CSSProperties } from "@stylec/content-mapper/runtime";
```

## Usage

```sh
pnpm add @stylec/content-mapper
```

Add the mapper to `tsconfig.json`:

```json
{
  "contentMappers": [
    {
      "package": "@stylec/content-mapper"
    }
  ]
}
```

Run TypeScript with `--runExternalCode`:

```sh
tsc --noEmit --runExternalCode
```

Requires TypeScript 7.1 or newer.
