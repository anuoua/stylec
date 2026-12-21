# @stylec/content-mapper

## 0.1.0

### Minor Changes

- 47eae68: Breaking: migrate to the TypeScript 7.1 content mapper.

  - Replace `@stylec/cli` with `@stylec/content-mapper`, which provides both the content mapper (for `.stylec.css` imports) and the runtime at `@stylec/content-mapper/runtime`.
  - Merge `@stylec/runtime` into `@stylec/content-mapper`; generated modules now import from `@stylec/content-mapper/runtime`.
  - Remove `@stylec/ts-plugin` (go-to-definition is now handled by the content mapper).
  - Remove the `@stylec/vscode` extension.
  - `@stylec/compiler`: `compile()` now accepts `format: "ts" | "js"` and returns `spanMappings` instead of a source map; `__hash` is exported from `@stylec/compiler/hash`.
  - `@stylec/vite`: `stylec()` no longer scans `include` directories, writes `.stylec.ts` files, or supports the `format` option. `.stylec.css` imports are compiled on demand to in-memory virtual JS modules with HMR.
  - Require TypeScript 7.1+ and `--runExternalCode` for type-checking.

### Patch Changes

- Updated dependencies [47eae68]
  - @stylec/compiler@0.1.0
