// file: examples/1.5/map-set-what-ifs.mts
import assert from "node:assert/strict"; // Section 1.1.7

const m = new Map([["a", 1], ["b", 2]]);
m.set("a", 9); // an existing key keeps its place
console.log([...m]);
const s = new Set(["a", "b"]);
s.delete("a");
s.add("a"); // deleted, then added again: now last
console.log([...s]);

const parsed = JSON.parse('["PEN"]'); // any (Section 1.3.3): tsc checks nothing
try {
  new Set(["MUG", "PEN"]).difference(parsed); // an array is not set-like
} catch (error) {
  console.log(String(error));
}
console.log(new Set([1, 2]).difference(new Map([[1, "a"]]))); // a Map: its keys

// deepEqual compares Map and Set contents, ignoring insertion order
assert.deepEqual(new Map([["x", 1], ["y", 2]]), new Map([["y", 2], ["x", 1]]));
assert.deepEqual(new Set(["x", "y"]), new Set(["y", "x"]));
assert.deepEqual(Object.entries(Object.groupBy([1], () => "a")), [["a", [1]]]);
console.log("passed: Map, Set, entries");
try {
  assert.deepEqual(Object.groupBy([1], () => "a"), { a: [1] }); // prototypes differ
} catch (error) {
  console.log(String(error).split("\n")[0]); // first line of the message
}
