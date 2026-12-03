// file: examples/1.8/dual/hazard.mts
// One process uses the package both ways: as an import here, and through require(),
// as a CommonJS dependency would. Each name resolves through "exports" (self-reference).
import { createRequire } from "node:module";
import { AppError } from "dual-demo";

const require = createRequire(import.meta.url);
const required: unknown = require("dual-demo");

if (typeof required === "object" && required !== null && "invalidOrder" in required) {
  if (typeof required.invalidOrder === "function" && "AppError" in required) {
    const error: unknown = required.invalidOrder("order has no lines");
    console.log("instanceof AppError:", error instanceof AppError);
    console.log("same class:", required.AppError === AppError);
    const code = Error.isError(error) && "code" in error ? error.code : undefined;
    console.log("isError and code:", Error.isError(error), code);
  }
}
