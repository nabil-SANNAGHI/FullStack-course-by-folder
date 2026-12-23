// file: examples/4.10/report-probe.mts
// Starts two children (this file, "child"): one plain, one with --report-exclude-env.
// Each has a fake token in its environment and calls process.report.getReport() and
// writeReport() (to a temp folder). The child's needle is built from pieces, so the
// token never appears in any command line, and no value of the environment is printed.
// Usage: node examples/4.10/report-probe.mts [--samples]
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const needle = ["tok", "fake1", "abcdefghijklmnop"].join("_");

if (process.argv[2] === "child") {
  const t0 = performance.now();
  const report = process.report.getReport() as Record<string, unknown>;
  const ms = performance.now() - t0;
  const header = report["header"] as Record<string, unknown>;
  const text = JSON.stringify(report);
  const env = report["environmentVariables"] as Record<string, string> | undefined;
  const t1 = performance.now();
  const file = process.report.writeReport();
  const writeMs = performance.now() - t1;
  console.log(JSON.stringify({
    keys: Object.keys(report),
    reportVersion: header["reportVersion"],
    event: header["event"],
    trigger: header["trigger"],
    hasEnv: env !== undefined,
    envEntries: env === undefined ? 0 : Object.keys(env).length,
    found: text.includes(needle),
    file: join(process.cwd(), file),
    ms: Math.round(ms * 10) / 10,
    writeMs: Math.round(writeMs * 10) / 10,
  }));
} else {
  const samples = process.argv[2] === "--samples";
  const dir = mkdtempSync(join(tmpdir(), "report-"));
  const env: NodeJS.ProcessEnv = { ...process.env, API_TOKEN: needle };
  delete env["NODE_OPTIONS"];
  try {
    for (const flags of [[], ["--report-exclude-env"]]) {
      const run = spawnSync(
        process.execPath, [...flags, process.argv[1] ?? "", "child"],
        { cwd: dir, env, encoding: "utf8", timeout: 30_000 },
      );
      const out = JSON.parse(run.stdout.trim()) as Record<string, unknown>;
      const label = flags.length === 0 ? "default" : flags[0];
      if (samples) {
        console.log(`${label}: getReport() took ${out["ms"]} ms, writeReport() ` +
          `${out["writeMs"]} ms (about ${out["envEntries"]} env entries)`);
        continue;
      }
      if (flags.length === 0) {
        const keys = out["keys"] as string[];
        console.log(`top-level keys: ${keys.slice(0, 4).join(", ")},`);
        console.log(`  ${keys.slice(4, 8).join(", ")},`);
        console.log(`  ${keys.slice(8).join(", ")}`);
        console.log(`header.reportVersion ${out["reportVersion"]}, event ` +
          `"${out["event"]}", trigger "${out["trigger"]}"`);
        for (const line of run.stderr.split("\n").filter((l) => l !== "")) {
          console.log("stderr: " + line.replace(/report\.[\d.]+\.json/,
            "report.<date>.<time>.<pid>.<tid>.<seq>.json"));
        }
        const path = String(out["file"]);
        console.log(`report file mode ${(statSync(path).mode & 0o777).toString(8)}`);
      }
      console.log(`${label}: environmentVariables ` +
        `${out["hasEnv"] === true ? "present" : "absent"}, fake token ` +
        `${out["found"] === true ? "found" : "not found"} in the report`);
    }
    console.log(`files written: ${readdirSync(dir).length}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
