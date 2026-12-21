import { readFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { compile } from "@stylec/compiler";
import type { HmrContext, Plugin } from "vite";

const VIRTUAL_PREFIX = "\0stylec:";
const VIRTUAL_SUFFIX = ".js";

export function isStylecFile(file: string): boolean {
  return file.endsWith(".stylec.css");
}

export function virtualId(file: string): string {
  return VIRTUAL_PREFIX + file + VIRTUAL_SUFFIX;
}

function fileFromVirtualId(id: string): string | undefined {
  if (!id.startsWith(VIRTUAL_PREFIX) || !id.endsWith(VIRTUAL_SUFFIX)) return undefined;
  return id.slice(VIRTUAL_PREFIX.length, -VIRTUAL_SUFFIX.length);
}

export function stylec(): Plugin {
  return {
    name: "stylec",
    enforce: "pre",

    async resolveId(source, importer) {
      if (source.includes("?") || !isStylecFile(source)) return null;

      // Let Vite/Rollup resolve aliases and bare specifiers first.
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      const candidate =
        resolved?.id ??
        (isAbsolute(source)
          ? source
          : resolve(importer ? dirname(importer) : process.cwd(), source));
      if (resolved?.external || !isStylecFile(candidate)) return null;
      return virtualId(candidate);
    },

    load(id) {
      const file = fileFromVirtualId(id);
      if (file === undefined) return null;
      this.addWatchFile(file);
      const source = readFileSync(file, "utf8");
      const { code } = compile(source, { format: "js" });
      return { code, map: null };
    },

    handleHotUpdate(ctx: HmrContext) {
      if (!isStylecFile(ctx.file)) return;
      const module = ctx.server.moduleGraph.getModuleById(virtualId(ctx.file));
      if (!module) return;
      ctx.server.moduleGraph.invalidateModule(module);
      return [module];
    },
  };
}

export default stylec;
