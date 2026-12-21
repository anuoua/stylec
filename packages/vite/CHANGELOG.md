# @stylec/vite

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

## 0.0.11

### Patch Changes

- Updated dependencies
  - @stylec/compiler@0.0.11
  - @stylec/cli@0.0.11

## 0.0.10

### Patch Changes

- Derive override names from classes
- Updated dependencies
  - @stylec/compiler@0.0.10
  - @stylec/cli@0.0.10

## 0.0.9

### Patch Changes

- Shrink override() codegen with a loop
- Updated dependencies
  - @stylec/compiler@0.0.9
  - @stylec/cli@0.0.9

## 0.0.8

### Patch Changes

- Remove export default
- Updated dependencies
  - @stylec/compiler@0.0.8
  - @stylec/cli@0.0.8

## 0.0.7

### Patch Changes

- Refact and add format feature
- Updated dependencies
  - @stylec/compiler@0.0.7
  - @stylec/cli@0.0.7

## 0.0.6

### Patch Changes

- Just plus one
- Updated dependencies
  - @stylec/compiler@0.0.6

## 0.0.5

### Patch Changes

- Fix ts-plugin & export cssHash
- Updated dependencies
  - @stylec/compiler@0.0.5

## 0.0.4

### Patch Changes

- drop s_ prefix type-check override via CSSProperties
- Updated dependencies
  - @stylec/compiler@0.0.4

## 0.0.3

### Patch Changes

- 1cd4e8e: Chore build & refact
- Updated dependencies [1cd4e8e]
  - @stylec/compiler@0.0.3

## 0.0.2

### Patch Changes

- Fist publish
- Updated dependencies
  - @stylec/compiler@0.0.2
