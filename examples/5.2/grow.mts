// file: examples/5.2/grow.mts
// The two folder styles after `invoices` joins `orders`: files are created in a
// temporary folder and listed (the listing is all this example claims).
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const parts = ["router", "controller", "service", "repository", "schemas"];
const features = ["orders", "invoices"];
const root = mkdtempSync(join(tmpdir(), "grow-"));
try {
  for (const feature of features) {
    mkdirSync(join(root, "by-feature", feature), { recursive: true });
    for (const part of parts) {
      writeFileSync(join(root, "by-feature", feature, `${part}.mts`), "");
      mkdirSync(join(root, "by-layer", part), { recursive: true });
      writeFileSync(join(root, "by-layer", part, `${feature}.mts`), "");
    }
  }
  for (const style of ["by-feature", "by-layer"]) {
    const files = readdirSync(join(root, style), { recursive: true, encoding: "utf8" });
    console.log(style);
    for (const file of files.filter((f) => f.endsWith(".mts")).sort()) {
      console.log(`  ${file}`);
    }
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
