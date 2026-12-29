// file: examples/5.1/lab-a-package.mts
// Section 5.1.11: what Lab A changed in acme-orders/package.json, read from the file.
// Run from the repository root: node examples/5.1/lab-a-package.mts
import { readFileSync } from "node:fs";

interface Manifest {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
}

const manifest = JSON.parse(readFileSync("acme-orders/package.json", "utf8")) as Manifest;
const { dependencies, devDependencies, scripts } = manifest;
console.log("dependencies.express:", dependencies["express"]);
console.log("devDependencies.@types/express:", devDependencies["@types/express"]);
for (const name of ["typecheck", "dev:express"]) {
  console.log(`scripts.${name}:\n  ${scripts[name]}`);
}
console.log("scripts.test (the glob):", /"(\{[^"]+\})/.exec(scripts["test"] ?? "")?.[1]);
