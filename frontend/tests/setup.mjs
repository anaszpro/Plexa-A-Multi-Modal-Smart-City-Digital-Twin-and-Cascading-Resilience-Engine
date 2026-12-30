// Node does not know the "@/..." import shortcut from tsconfig.json. This teaches it.
import { registerHooks } from "node:module";

const sourceFolder = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);

    const file = new URL(`${specifier.slice(2)}.ts`, sourceFolder);
    return nextResolve(file.href, context);
  },
});
