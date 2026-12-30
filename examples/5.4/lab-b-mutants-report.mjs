// file: examples/5.4/lab-b-mutants-report.mjs
// Summarises the verdicts of probe-lab-b-mutants.sh (copied from mutants-report.mjs, which
// Lab A uses, with two more lines: the survivors that only change the counts of the
// summary, and the runs that left a folder behind). Usage:
//   node mutants-report.mjs <verdicts.tsv> <reasons.tsv>
// A reasons row is: file, line, class, from, to, reason (TAB-separated); line, from and
// to may be * for "any". A survivor with no row prints "NO REASON GIVEN": the probe is
// not finished until none does.
import { readFileSync } from "node:fs";

const [verdictsFile, reasonsFile] = process.argv.slice(2);
const rows = readFileSync(verdictsFile, "utf8").trim().split("\n").map((l) => {
  const [id, verdict, how, file, line, cls, from, to] = l.split("\t");
  return { id, verdict, how, file: file.split("/").pop(), line, cls, from, to };
});
const reasons = readFileSync(reasonsFile, "utf8").split("\n").filter((l) => l && l[0] !== "#")
  .map((l) => l.split("\t"));
const say = (text) => wrap(text, 86).forEach((row, i) =>
  console.log(i === 0 ? row : `    ${row}`));
const is = (want, got) => want === "*" || want === got;
const reasonOf = (m) => reasons.find(([f, ln, c, from, to]) =>
  f === m.file && is(ln, m.line) && c === m.cls && is(from, m.from) && is(to, m.to))?.[5];

const count = (xs, key) => xs.reduce((o, x) => ((o[key(x)] = (o[key(x)] ?? 0) + 1), o), {});
const run = rows.filter((r) => r.verdict !== "skipped");
const skipped = rows.filter((r) => r.verdict === "skipped");
const killedSuite = run.filter((r) => r.verdict === "killed" && r.how.startsWith("own tests"));
const killedRouter = run.filter((r) => r.verdict === "killed" && !r.how.startsWith("own tests"));
const hung = run.filter((r) => r.verdict === "hung");
const survived = run.filter((r) => r.verdict === "survived");
const pad = (s, n) => String(s).padEnd(n);
function wrap(text, width) {
  const rows = [];
  let row = "";
  for (const word of text.split(" ")) {
    if (row && `${row} ${word}`.length > width) { rows.push(row); row = word; }
    else row = row ? `${row} ${word}` : word;
  }
  return [...rows, row];
}
say(`generated ${rows.length}: skipped ${skipped.length} ` +
  `(${Object.entries(count(skipped, (r) => r.how)).map(([k, v]) => `${v} ${k}`).join(", ")})`);
say(`run ${run.length}: killed by the module's own test file ${killedSuite.length}, ` +
  `killed only by another test file ${killedRouter.length}, hung ${hung.length}, ` +
  `survived ${survived.length}`);
const countsOnly = survived.filter((r) => r.how.includes("counts only"));
say(`survivors that pass every test and change only the summary's pass or skipped ` +
  `counts: ${countsOnly.length}`);
const leaks = run.filter((r) => r.how.includes("LEFT"));
say(`runs that left a process (killed by pid) or a folder behind: ${leaks.length}` +
  `${leaks.length ? ` (${leaks.map((r) => `${r.file}:${r.line} ${r.verdict}`).join("; ")})` : ""}`);
console.log("by class (run: killed + hung / survived):");
for (const [cls, n] of Object.entries(count(run, (r) => r.cls)).sort()) {
  const s = survived.filter((r) => r.cls === cls).length;
  console.log(`  ${pad(cls, 18)} ${pad(n, 4)} ${n - s} / ${s}`);
}
console.log("by file:");
for (const [file, n] of Object.entries(count(run, (r) => r.file)).sort()) {
  const s = survived.filter((r) => r.file === file).length;
  console.log(`  ${pad(file, 24)} ${pad(n, 4)} ${n - s} / ${s}`);
}
const exits = count(hung, (r) => /exit (\d+)/.exec(r.how)?.[1] ?? "?");
const exitList = Object.entries(exits).map(([k, v]) => `exit ${k} x ${v}`).join(", ");
say(`hung (still running at the 60 s limit, ended by timeout): ${exitList}; ` +
  `137 would mean the -k kill was needed`);
console.log(`survivors (${survived.length}), grouped by reason (count, reason, then ` +
  "file:line, class, change):");
const groups = new Map();
for (const r of survived) {
  const reason = reasonOf(r) ?? "NO REASON GIVEN";
  groups.set(reason, [...(groups.get(reason) ?? []), r]);
}
for (const [reason, members] of groups) {
  wrap(`${members.length}x ${reason}`, 84).forEach((row, i) =>
    console.log(i === 0 ? `  ${row}` : `      ${row}`));
  for (const r of members) {
    const head = `${r.file}:${r.line} ${r.cls}: ${r.from} => ${r.to || "(deleted)"}`;
    wrap(head, 78).forEach((row, i) => console.log(i === 0 ? `    - ${row}` : `        ${row}`));
  }
}
