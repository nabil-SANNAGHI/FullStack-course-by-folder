// file: examples/1.5/clinic-live-iteration.mts
// broken: each SKU in the cart adds an accessory SKU to the Set being looped over
const cart = new Set([1, 2, 3]);
const visited: number[] = [];
for (const sku of cart) {
  visited.push(sku);
  if (sku < 4) cart.add(sku + 3); // guard: without it this loop never ends
}
console.log("set:", visited);

const lines = [1, 2, 3];
const seen: number[] = [];
for (const line of lines) {
  seen.push(line);
  if (line === 3) lines.push(10, 20); // push appends in place (Section 1.5.2)
}
console.log("array:", seen);

// deleting is safe: an item deleted before the loop reaches it is skipped
const ids = new Set([1, 2, 3]);
for (const id of ids) {
  if (id === 1) ids.delete(2);
  console.log("set", id);
}

// fix: loop over a snapshot copy; additions wait for the next pass
const fixed = new Set([1, 2, 3]);
const fixedVisits: number[] = [];
for (const sku of [...fixed]) {
  fixedVisits.push(sku);
  fixed.add(sku + 3);
}
console.log("snapshot:", fixedVisits, fixed.size);
