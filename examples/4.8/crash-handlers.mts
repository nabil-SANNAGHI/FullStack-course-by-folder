// file: examples/4.8/crash-handlers.mts
// A failure in a timer or a promise nobody handles, under five handler policies.
// Usage: node crash-handlers.mts <none|log|exitcode|exit|policy> <throw|reject>
import { writeSync } from "node:fs";

const [mode = "none", kind = "throw"] = process.argv.slice(2);
const say = (text: string): void => void writeSync(1, `${text}\n`);
let dying = false;

function onFailure(reason: unknown, origin: string): void {
  const message = reason instanceof Error ? reason.message : String(reason);
  if (mode === "policy") {
    if (dying) return; // a second failure while dying logs nothing
    dying = true;
    writeSync(2, `${JSON.stringify({ level: "fatal", origin, message })}\n`);
    process.exit(1); // the line is written: writeSync cannot be lost at exit
  }
  say(`handler: ${origin}: ${message}`);
  if (mode === "exitcode") process.exitCode = kind === "throw" ? 70 : 71;
  if (mode === "exit") process.exit(70);
}

if (mode !== "none") {
  process.on("uncaughtException", (error, origin) => onFailure(error, origin));
  process.on("unhandledRejection", (reason) => onFailure(reason, "rejection"));
}
process.on("exit", (code) => say(`exit event: code ${code}`));
setTimeout(() => say("timer ran"), 50);

if (kind === "throw") setTimeout(() => { throw new Error("boom in timer"); }, 10);
else void Promise.reject(new Error("boom in promise"));
