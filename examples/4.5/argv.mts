// file: examples/4.5/argv.mts
// What did the shell hand us? node --no-warnings argv.mts -f a.txt -v --tag x rest
import { parseArgs } from "node:util";

console.log("argv     ", JSON.stringify(process.argv.slice(2)));
console.log("execArgv ", JSON.stringify(process.execArgv));
console.log("argv0    ", process.argv0);

const options = {
  file: { type: "string", short: "f" },
  verbose: { type: "boolean", short: "v" },
  tag: { type: "string", multiple: true },
} as const;

const cases = [
  ["-f", "a.txt", "-v", "--tag", "x", "--tag", "y", "rest"],
  ["--nope"],
  ["--file"],
  ["-v=1"],
  ["--file=x", "--", "-v"],
];
for (const args of cases) {
  try {
    const { values, positionals } = parseArgs({ args, options, allowPositionals: true });
    console.log(args.join(" "));
    console.log("  =>", JSON.stringify({ values, positionals }));
  } catch (error) {
    const e = error as NodeJS.ErrnoException;
    console.log(args.join(" "));
    console.log("  =>", e.name, e.code);
  }
}
