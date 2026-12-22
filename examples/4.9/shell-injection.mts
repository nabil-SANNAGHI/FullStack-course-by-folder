// file: examples/4.9/shell-injection.mts
// The same attacker-controlled name through exec (a shell) and execFile (no shell).
// The payload only runs echo; process.execPath shows an option read as an argument.
import { exec, execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(exec);
const runFile = promisify(execFile);
const name = "a; echo INJECTED";

const viaShell = await run(`echo ${name}`);
console.log("exec:", JSON.stringify(viaShell.stdout));
const viaArgs = await runFile("echo", [name]);
console.log("execFile:", JSON.stringify(viaArgs.stdout));

const safe = /^[A-Za-z0-9._][A-Za-z0-9._-]*$/;
for (const input of ["report.txt", "--version", name]) {
  console.log(`${input}: allowed=${safe.test(input)}`);
}
const option = await runFile(process.execPath, ["--version"]);
console.log("execFile node --version:", JSON.stringify(option.stdout.trim()));
const ended = await runFile(process.execPath, ["--", "--version"]).catch(
  (error: { code: number }) => error.code);
console.log("execFile node -- --version: exit code", ended);
