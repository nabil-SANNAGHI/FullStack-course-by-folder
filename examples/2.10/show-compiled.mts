// file: examples/2.10/show-compiled.mts
// Prints what React Compiler emits for one file, then one line per compiler event.
// Usage: node examples/2.10/show-compiled.mts examples/2.10/<file>.tsx [mode]
// mode is a compilationMode: infer (default), annotation or all (Section 2.10.6).
import { transformSync } from "@babel/core";
import { readFileSync } from "node:fs";

// The fields of the compiler's logger events this script prints.
type CompilerEvent = {
  kind: string;
  fnLoc?: { start: { line: number } } | null; // where the compiled function starts
  fnName?: string | null;
  reason?: string;
  detail?: { reason: string; description?: string | null };
};

const [filename, mode = "infer"] = process.argv.slice(2);
if (filename === undefined) throw new Error("usage: show-compiled.mts <file> [mode]");

const events = new Set<string>(); // a function can report the same error twice
const logger = {
  logEvent(_file: string | null, event: CompilerEvent): void {
    const at = `line ${event.fnLoc?.start.line ?? "?"}`;
    if (event.kind === "CompileSuccess") events.add(`CompileSuccess ${event.fnName}`);
    if (event.kind === "CompileSkip") events.add(`CompileSkip ${at}: ${event.reason}`);
    if (event.kind === "CompileError") {
      const { reason, description } = event.detail ?? { reason: "unknown" };
      const more = description ? ` | ${description}` : "";
      events.add(`CompileError ${at}: ${reason}${more}`);
    }
  },
};

const result = transformSync(readFileSync(filename, "utf8"), {
  filename,
  configFile: false,
  babelrc: false,
  // Parse TSX but do not transform it: the output keeps the JSX, so it stays readable.
  // Only the compiler runs.
  parserOpts: { plugins: ["typescript", "jsx"] },
  plugins: [["babel-plugin-react-compiler", { compilationMode: mode, logger }]],
});
console.log(result?.code);
console.log("--- compiler events ---");
console.log(events.size > 0 ? [...events].join("\n") : "(none)");
