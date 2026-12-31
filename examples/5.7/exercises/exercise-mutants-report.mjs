// file: examples/5.7/exercises/exercise-mutants-report.mjs
// Summarises the verdicts of probe-exercise-mutants.sh (Section 5.7.14). Usage:
//   node exercise-mutants-report.mjs <verdicts.tsv> <reasons.tsv>
// A reasons row is: file, line, class, from, to, reason (TAB-separated); line, class,
// from and to may be * for "any". A survivor with no row prints "NO REASON GIVEN".
import { readFileSync } from "node:fs";

const [verdictsFile, reasonsFile] = process.argv.slice(2);
const rows = readFileSync(verdictsFile, "utf8").trim().split("\n").map((l) => {
  const [id, verdict, how, file, line, cls, from, to] = l.split("\t");
  const name = file.split("/").pop();
  return { id, verdict, how, file: name, path: file, line, cls, from, to };
});
const reasons = readFileSync(reasonsFile, "utf8").split("\n")
  .filter((l) => l && l[0] !== "#").map((l) => l.split("\t"));
const is = (want, got) => want === "*" || want === got;
const reasonOf = (m) => reasons.find(([f, ln, c, from, to]) =>
  f === m.file && is(ln, m.line) && is(c, m.cls) && is(from, m.from) &&
  is(to, m.to))?.[5];
const wrap = (text, width) => {
  const out = [];
  let row = "";
  for (const word of text.split(" ")) {
    if (row && `${row} ${word}`.length > width) { out.push(row); row = word; }
    else row = row ? `${row} ${word}` : word;
  }
  return [...out, row];
};
const exerciseOf = (path) => /ex-([a-z0-9-]+)\//.exec(path)[1];
const run = rows.filter((r) => r.verdict !== "skipped");
const skipped = rows.filter((r) => r.verdict === "skipped");
const hung = run.filter((r) => r.verdict === "hung");
const survived = run.filter((r) => r.verdict === "survived");
const typed = run.filter((r) => r.verdict === "typed");
const gen = run.filter((r) => r.id.startsWith("g")).length;
console.log(`listed ${rows.length}: skipped ${skipped.length} ` +
  `(${[...new Set(skipped.map((r) => r.how))].join("; ") || "none"})`);
const dead = run.length - survived.length - hung.length - typed.length;
console.log(`run ${run.length} (${gen} generated, ${run.length - gen} hand-written):`);
console.log(`  killed by a check ${dead}, killed by the type check only ${typed.length},`);
console.log(`  hung ${hung.length}, survived ${survived.length}`);
for (const ex of ["delete", "latency", "currency", "tenant-test", "after-commit", "break"]) {
  const mine = run.filter((r) => exerciseOf(r.path) === ex);
  const n = mine.filter((r) => r.verdict !== "survived").length;
  console.log(`  ex-${ex}: ${n} of ${mine.length} mutants killed`);
}
const left = run.filter((r) => r.how.includes("LEFT")).length;
console.log(`runs that left a process behind (killed by pid): ${left}`);
const exits = {};
for (const r of hung) {
  const code = /exit (\d+)/.exec(r.how)?.[1] ?? "?";
  exits[code] = (exits[code] ?? 0) + 1;
}
const list = Object.entries(exits).map(([k, v]) => `exit ${k} x ${v}`).join(", ");
console.log(`hung (still running at the 15 s limit): ${list || "none"};`);
console.log("  137 would mean the -k kill was needed");
for (const r of hung) {
  wrap(`hung: ${r.file}:${r.line} ${r.cls}: ${r.from} => ${r.to || "(deleted)"}`, 84)
    .forEach((row, i) => console.log(i === 0 ? `  ${row}` : `      ${row}`));
}
console.log(`survivors (${survived.length}), grouped by reason (count, reason, then ` +
  "file:line, class, change):");
const groups = new Map();
for (const r of survived) {
  const reason = reasonOf(r) ?? "NO REASON GIVEN";
  groups.set(reason, [...(groups.get(reason) ?? []), r]);
}
for (const [reason, members] of groups) {
  wrap(`${members.length}x ${reason}`, 84).forEach((row, i) => {
    console.log(i === 0 ? `  ${row}` : `      ${row}`);
  });
  for (const r of members) {
    const head = `${r.file}:${r.line} ${r.cls}: ${r.from} => ${r.to || "(deleted)"}`;
    wrap(head, 78).forEach((row, i) => {
      console.log(i === 0 ? `    - ${row}` : `        ${row}`);
    });
  }
}
