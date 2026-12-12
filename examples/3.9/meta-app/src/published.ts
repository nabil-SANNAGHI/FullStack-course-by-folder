// file: examples/3.9/meta-app/src/published.ts
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The SKUs on sale, one per line. A real shop reads its product store; a
// file lets the probe "publish" a product after the build with one echo.
export function publishedSkus(): string[] {
  const file = join(process.cwd(), "data", "published.txt");
  return readFileSync(file, "utf8").split("\n").filter((line) => line !== "");
}
