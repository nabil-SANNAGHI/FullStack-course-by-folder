// file: acme-orders/server/bin/import-orders.mts
// Usage: node server/bin/import-orders.mts [--file rows.ndjson] [--store dir]
// Sets the exit code and returns: process.exit() could cut off output still waiting
// in a pipe (Section 4.5.9).
import { runImport } from "../src/store/import-run.mts";

process.exitCode = await runImport({
  args: process.argv.slice(2),
  env: process.env,
  stdin: process.stdin,
  stdout: process.stdout,
  stderr: process.stderr,
});
