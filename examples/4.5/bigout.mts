// file: examples/4.5/bigout.mts
// Eight 1 MiB writes to stdout, then leave: node bigout.mts exit | natural.
// The facts about the writes go to stderr, so stdout carries only the data.
const mode = process.argv[2] === "exit" ? "exit" : "natural";
const chunk = Buffer.alloc(1024 * 1024, "x");
let refused = 0;
for (let i = 0; i < 8; i++) {
  if (!process.stdout.write(chunk)) refused++;
}
console.error(`${mode}: write() false ${refused} times,`,
  `writableLength ${process.stdout.writableLength}`);
if (mode === "exit") process.exit(0);
process.exitCode = 0;
