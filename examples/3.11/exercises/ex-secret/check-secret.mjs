// file: examples/3.11/exercises/ex-secret/check-secret.mjs
// Usage (in the app folder): node check-secret.mjs
// Runs `npm run build` and passes only when the build fails and its output names the
// server-only package.
import { spawnSync } from "node:child_process";

const run = spawnSync("npm", ["run", "build"], {
  encoding: "utf8",
  env: { ...process.env, PAYMENT_KEY: "sk_fake_key_0101", FORCE_COLOR: "0" },
  timeout: 600_000,
});
const text = `${run.stdout}${run.stderr}`;
const failed = run.status !== 0;
const named = /server-only/.test(text);
console.log(`build: ${failed ? "FAILED" : "passed"}`);
console.log(`output names server-only: ${named ? "yes" : "no"}`);
const ok = failed && named;
console.log(ok ? "PASS: the import is a build error" : "FAIL: the build must fail");
process.exit(ok ? 0 : 1);
