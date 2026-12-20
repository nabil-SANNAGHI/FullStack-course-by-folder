// file: examples/4.1/builtins.mts
import { builtinModules, isBuiltin } from "node:module";

const prefixed = builtinModules.filter((name) => name.startsWith("node:"));
console.log(`only with the prefix: ${prefixed.join(" ")}`);
for (const name of ["fs", "node:fs", "test", "node:test"]) {
  console.log(`isBuiltin("${name}") ${isBuiltin(name)}`);
}
// @types/node declares no process.binding (TS2339), so read it by name.
console.log(`typeof process.binding ${typeof Reflect.get(process, "binding")}`);
