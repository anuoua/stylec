import type { Properties } from "csstype";
import { __hash } from "@stylec/compiler/hash";

export { __hash };

export type CSSProperties = Properties & {
  [key: `-${string}`]: string | number | undefined;
};

export function __toDecl(obj: CSSProperties): string {
  let out = "";
  const rec = obj as Record<string, string | number | undefined>;
  for (const key in rec) {
    if (!Object.prototype.hasOwnProperty.call(rec, key)) continue;
    const val = rec[key];
    if (val === undefined) continue;
    const kebab = key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
    out += kebab + ":" + val + ";";
  }
  return out;
}

export function __override<T extends string>(
  names: readonly T[],
  tmpl: (h: string) => string,
  cssHash: string,
  patch: Partial<Record<T, CSSProperties>>,
): { css: string; classes: Record<T, string>; cssHash: string } {
  const h = __hash(cssHash + JSON.stringify(patch));
  const classes = {} as Record<T, string>;
  let extra = "";
  for (const name of names) {
    classes[name] = name + "_" + h;
    const decl = patch[name];
    if (decl) extra += "." + name + "_" + h + "{" + __toDecl(decl) + "}";
  }
  return { css: tmpl(h) + extra, classes, cssHash: h };
}
