// file: examples/4.8/env-load.mts
// process.loadEnvFile copies a file into process.env but keeps variables already set.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "acme-env-"));
try {
  const file = join(dir, "app.env");
  writeFileSync(file, "PORT=4000\nREGION=eu\nEMPTY=\n");
  process.env.PORT = "9000";
  console.log("before", process.env.PORT, process.env.REGION, process.env.EMPTY);
  const returned = process.loadEnvFile(file);
  console.log("returned", returned);
  const empty = JSON.stringify(process.env.EMPTY);
  console.log("after ", process.env.PORT, process.env.REGION, empty);
  try {
    process.loadEnvFile(join(dir, "missing.env"));
  } catch (error) {
    console.log("missing", (error as NodeJS.ErrnoException).code);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
