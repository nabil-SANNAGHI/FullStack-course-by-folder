// file: examples/1.5/clinic-map-json.mts
import assert from "node:assert/strict";

const counts = new Map([["placed", 2], ["draft", 1]]); // Map<string, number>

// broken: the dashboard's response body
console.log(JSON.stringify({ counts }));

// fix: convert at the boundary, to an object (string keys) or to entries (any keys)
const sent = JSON.stringify({ counts: Object.fromEntries(counts) });
console.log(sent);
console.log(JSON.stringify({ counts: [...counts] }));

// a round-trip check: parse what was sent, rebuild the Map, compare with the original
const body = JSON.parse(sent); // any: tsc trusts it (Section 1.5.4)
assert.deepEqual(new Map(Object.entries(body.counts)), counts);
console.log("round trip ok");
