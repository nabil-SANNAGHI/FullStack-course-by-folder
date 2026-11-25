// file: examples/2.10/compiler-audit.mts
// Adoption audit: runs React Compiler over every .tsx file in a folder and prints one
// line per file: what compiled, and what was skipped and why. Nothing is written.
// Usage: node examples/2.10/compiler-audit.mts examples/2.10/audit [mode]
import { transformSync } from "@babel/core";
import { globSync, readFileSync } from "node:fs";

type CompilerEvent = {
  kind: string;
  fnLoc?: { start: { line: number } } | null;
  fnName?: string | null;
  reason?: string;
  detail?: { reason: string };
};

const [folder, mode = "infer"] = process.argv.slice(2);
if (folder === undefined) throw new Error("usage: compiler-audit.mts <folder> [mode]");

for (const filename of globSync(`${folder}/**/*.tsx`).sort()) {
  const notes = new Set<string>(); // a function can report the same error twice
  const logger = {
    logEvent(_file: string | null, event: CompilerEvent): void {
      const at = `line ${event.fnLoc?.start.line ?? "?"}`;
      if (event.kind === "CompileSuccess") notes.add(`compiled ${event.fnName}`);
      if (event.kind === "CompileSkip") notes.add(`SKIPPED ${at}: ${event.reason}`);
      if (event.kind === "CompileError") {
        notes.add(`SKIPPED ${at}: ${event.detail?.reason ?? "unknown"}`);
      }
    },
  };
  transformSync(readFileSync(filename, "utf8"), {
    filename,
    configFile: false,
    babelrc: false,
    code: false, // only the logger events matter here
    parserOpts: { plugins: ["typescript", "jsx"] },
    plugins: [["babel-plugin-react-compiler", { compilationMode: mode, logger }]],
  });
  const name = filename.slice(folder.length + 1);
  console.log(`${name}: ${notes.size > 0 ? [...notes].join("; ") : "nothing compiled"}`);
}
