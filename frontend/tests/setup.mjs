// Node does not understand two import habits of this project: the "@/..."
// shortcut from tsconfig.json, and leaving out the .ts ending. This teaches it both.
import { registerHooks } from "node:module";

const sourceFolder = new URL("../src/", import.meta.url).href;

function findSourceFile(specifier, importedFrom) {
  if (specifier.startsWith("@/")) {
    return `${sourceFolder}${specifier.slice(2)}.ts`;
  }
  if (specifier.startsWith(".") && importedFrom?.startsWith(sourceFolder)) {
    return `${specifier}.ts`;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const file = findSourceFile(specifier, context.parentURL);
    if (!file) return nextResolve(specifier, context);
    return { ...nextResolve(file, context), format: "module-typescript" };
  },
});
