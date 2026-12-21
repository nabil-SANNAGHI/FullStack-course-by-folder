// file: examples/4.5/conventions.mts
// The error-first callback, the throwing sync form and what promisify returns.
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "forms-"));
try {
  const missing = path.join(dir, "missing.json");

  fs.readFile(missing, (err, data) => {
    console.log("callback:", err?.code, "data", data);
  });
  await new Promise((resolve) => setImmediate(resolve));
  await fsp.stat(dir); // gives the callback time to arrive

  try {
    fs.readFileSync(missing);
  } catch (error) {
    console.log("sync throws:", (error as NodeJS.ErrnoException).code);
  }

  await fsp.readFile(missing).catch((error: NodeJS.ErrnoException) => {
    console.log("promise rejects:", error.code);
  });

  const promised = promisify(fs.readFile);
  console.log("promisify(fs.readFile) === fsp.readFile:", promised === fsp.readFile);
  console.log("typeof promisify.custom on setTimeout:",
    typeof (setTimeout as unknown as Record<symbol, unknown>)[promisify.custom]);

  try {
    // @ts-expect-error: the callback is required
    fs.readFile(missing);
  } catch (error) {
    console.log("no callback:", (error as NodeJS.ErrnoException).code);
  }
} finally {
  await fsp.rm(dir, { recursive: true, force: true });
}
