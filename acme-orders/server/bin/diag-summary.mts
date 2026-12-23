// file: acme-orders/server/bin/diag-summary.mts
// Usage: node server/bin/diag-summary.mts heap FILE | diff A B C [--min N] | cpu FILE |
//        folded FILE   (each with [--top N]; Section 4.10.12)
// Reads a .heapsnapshot or .cpuprofile written by the diagnostics endpoint, in another
// process than the one being diagnosed: parsing a file needs memory of its own. Prints
// constructor and function names and numbers, never the text of a string value. A name
// comes from the program (a class built from data is the usual case), so it is printed
// as found except that control characters are escaped. Exit 2: bad arguments; exit 1: a
// file that cannot be read or has an unknown layout.
import { parseArgs } from "node:util";
import { foldedStacks, readProfile, summariseProfile } from "../src/diag/cpu-summary.mts";
import {
  diffSnapshots,
  readSnapshot,
  summariseSnapshot,
} from "../src/diag/heap-summary.mts";

const USAGE = "usage: diag-summary.mts heap FILE | diff A B C [--min N] | cpu FILE | " +
  "folded FILE [--top N]";
const usage = (): never => {
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
};

function parse() {
  try {
    const { positionals, values } = parseArgs({
      allowPositionals: true,
      options: {
        top: { type: "string", default: "10" },
        min: { type: "string", default: "1" },
      },
    });
    const [command, ...files] = positionals;
    return { command, files, top: values.top ?? "", min: values.min ?? "" };
  } catch {
    return usage(); // an unknown option
  }
}
const { command, files, top: topText, min: minText } = parse();
const number = /^[1-9]\d*$/;
if (!number.test(topText) || !number.test(minText)) usage();
if (files.length !== (command === "diff" ? 3 : 1)) usage();
const top = Number(topText);

const cell = (value: string | number, width: number): string =>
  String(value).padStart(width);
// A newline would forge a row and an escape sequence would drive the terminal: show
// every control and format character (and the line separators) as \uXXXX.
const show = (name: string): string =>
  name.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
const label = (name: string): string => show(name).slice(0, 40).padEnd(40);
const print = (lines: string[]): void => {
  process.stdout.write(`${lines.join("\n")}\n`);
};

const file = files[0] ?? "";
try {
  if (command === "heap") {
    const rows = summariseSnapshot(readSnapshot(file)).slice(0, top);
    print([`${label("constructor")}${cell("count", 8)}${cell("shallow", 10)}` +
      cell("retained", 10),
      ...rows.map((r) => label(r.name) + cell(r.count, 8) + cell(r.shallow, 10) +
        cell(r.retained, 10))]);
  } else if (command === "diff") {
    const lists = files.map((f) => summariseSnapshot(readSnapshot(f)));
    const grown = diffSnapshots([lists[0] ?? [], lists[1] ?? [], lists[2] ?? []],
      Number(minText));
    print([`${label("grew in both steps")}${cell("first", 8)}${cell("second", 8)}` +
      cell("third", 8),
      ...grown.slice(0, top).map((g) => label(g.name) +
        g.counts.map((c) => cell(c, 8)).join(""))]);
    if (grown.length === 0) print(["(nothing grew in both steps)"]);
  } else if (command === "cpu") {
    const rows = summariseProfile(readProfile(file)).slice(0, top);
    print([`${label("function")}${cell("self us", 10)}${cell("total us", 10)}`,
      ...rows.map((r) => label(r.name) + cell(r.self, 10) + cell(r.total, 10))]);
  } else if (command === "folded") {
    print(foldedStacks(readProfile(file)).map(show));
  } else usage();
} catch (error) {
  // A missing file, bad JSON or an unknown layout: say what, without a stack trace.
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`diag-summary: ${reason}\n`);
  process.exit(1);
}
