// file: acme-orders/server/test/diag-summary-cli.test.mts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The command runs as a child process, so its exit code and streams are what a person
// sees. The files are tiny and made here; the child is ended by its timeout if stuck.
const CLI = fileURLToPath(new URL("../bin/diag-summary.mts", import.meta.url));
const run = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args], {
    env: { PATH: process.env["PATH"] ?? "" }, // the sandbox's NODE_OPTIONS stays out
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });

const EDGES =
  ["context", "element", "property", "internal", "hidden", "shortcut", "weak"];
const layout = {
  node_fields: ["type", "name", "id", "self_size", "edge_count", "detachedness"],
  edge_fields: ["type", "name_or_index", "to_node"],
  node_types: [["hidden", "object"]],
  edge_types: [EDGES],
};
// A root holding `count` Widgets of 16 bytes and `count` Gadgets of 24, in V8's layout.
const things = (count: number) => ({
  snapshot: { meta: layout },
  nodes: [0, 0, 1, 1, 2 * count, 0,
    ...Array(count).fill([1, 1, 2, 16, 0, 0]).flat(),
    ...Array(count).fill([1, 2, 3, 24, 0, 0]).flat()],
  edges: Array.from({ length: 2 * count }, (_, i) => [2, 0, (i + 1) * 6]).flat(),
  strings: ["", "Widget", "Gadget"],
});
// A profile whose root calls each of `names`; every function owns 10 microseconds.
const profileOf = (names: string[]) => ({
  nodes: [
    { id: 1, callFrame: { functionName: "(root)" },
      children: names.map((_, i) => i + 2) },
    ...names.map((functionName, i) => ({ id: i + 2, callFrame: { functionName } })),
  ],
  samples: [...names.map((_, i) => i + 2), 1],
  timeDeltas: [0, ...names.map(() => 10)], // the root's sample has no gap after it
});

test("a tiny file gives a table and exit 0; bad arguments give usage and exit 2",
  { timeout: 30_000 }, async (t) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "diag-summary-test-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const write = async (name: string, content: unknown): Promise<string> => {
      const file = path.join(dir, name);
      await writeFile(file, JSON.stringify(content));
      return file;
    };

    const long = "c".repeat(50); // a name longer than the column
    const profile = await write("a.cpuprofile", profileOf([long]));
    const cpu = run("cpu", profile);
    assert.equal(cpu.status, 0);
    assert.equal(cpu.stdout, [
      `${"function".padEnd(40)}   self us  total us`,
      `${"c".repeat(40)}        10        10`,
      `${"(root)".padEnd(40)}         0        10`,
      "",
    ].join("\n"));
    assert.equal(run("folded", profile).stdout, `${long} 10\n`);
    const wide = await write("w.cpuprofile", profileOf(
      Array.from({ length: 12 }, (_, i) => `f${i}`)));
    assert.equal(run("cpu", wide).stdout.split("\n").length, 12); // header, 10 rows, ""
    assert.equal(run("cpu", wide, "--top", "2").stdout.split("\n").length, 4);
    assert.equal(run("folded", wide, "--top", "2").stdout.split("\n").length, 13); // all

    const files = await Promise.all([1, 2, 3].map((n) =>
      write(`w${n}.heapsnapshot`, things(n))));
    assert.equal(run("heap", files[2] ?? "").stdout, [
      `${"constructor".padEnd(40)}   count   shallow  retained`,
      `${"Gadget".padEnd(40)}       3        72        72`,
      `${"Widget".padEnd(40)}       3        48        48`,
      "",
    ].join("\n"));
    assert.equal(run("heap", files[2] ?? "", "--top", "1").stdout.split("\n").length, 3);
    assert.equal(run("diff", ...files).stdout, [
      `${"grew in both steps".padEnd(40)}   first  second   third`,
      `${"Gadget".padEnd(40)}       1       2       3`,
      `${"Widget".padEnd(40)}       1       2       3`,
      "",
    ].join("\n"));
    assert.equal(run("diff", ...files, "--top", "1").stdout.split("\n").length, 3);
    assert.match(run("diff", ...files, "--min", "2").stdout, /nothing grew/); // +1 only
    const flat = files[0] ?? ""; // the same file three times: nothing grew
    assert.match(run("diff", flat, flat, flat).stdout, /nothing grew/);

    // A file that cannot be read: exit 1 and one line saying why, no stack trace.
    const notSnapshot = run("heap", profile);
    assert.equal(notSnapshot.status, 1);
    assert.match(notSnapshot.stderr, /^diag-summary: unknown snapshot layout: shape\n$/);
    assert.equal(run("cpu", flat).status, 1); // a snapshot is not a profile
    assert.equal(run("heap", path.join(dir, "missing")).status, 1);
    const frame = { functionName: "a" };
    const broken = [
      { nodes: [], samples: [1, 2], timeDeltas: [0] }, // one gap too few
      { nodes: [1], samples: [], timeDeltas: [] }, // a node that is not an object
      { nodes: [{ callFrame: frame }], samples: [], timeDeltas: [] }, // a node with no id
      { nodes: [{ id: "1", callFrame: frame }], samples: [], timeDeltas: [] }, // text id
      { nodes: [{ id: 1, callFrame: null }], samples: [], timeDeltas: [] }, // no frame
      { nodes: [{ id: 1, callFrame: "main" }], samples: [], timeDeltas: [] }, // text
      { nodes: [{ id: 1, callFrame: { functionName: 5 } }], samples: [], timeDeltas: [] },
      { nodes: [], samples: [1], timeDeltas: ["x"] }, // a gap that is text
    ];
    for (const [i, content] of broken.entries()) {
      const refused = run("cpu", await write(`b${i}.cpuprofile`, content));
      assert.equal(refused.status, 1, `broken profile ${i}`);
      assert.match(refused.stderr, /^diag-summary: not a \.cpuprofile/);
    }

    const usage = /^usage: diag-summary\.mts [^\n]*\n$/;
    for (const bad of [[], ["heap"], ["cpu", profile, "--top", "0"], ["diff", profile],
      ["nonsense", profile], ["cpu", profile, "--bogus"], ["cpu", profile, profile],
      ["diff", ...files, "--min", "0"], ["diff", ...files, "--min", "x"]]) {
      const refused = run(...bad);
      assert.equal(refused.status, 2, bad.join(" "));
      assert.match(refused.stderr, usage);
      assert.equal(refused.stdout, "");
    }
  });
