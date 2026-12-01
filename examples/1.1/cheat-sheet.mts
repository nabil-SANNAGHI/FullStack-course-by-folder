// file: examples/1.1/cheat-sheet.mts
// Chapter 1.1 on one page. Run: node examples/1.1/cheat-sheet.mts

// 1. Primitives copy the value; objects copy a reference to the same object.
const qty = 1;
let qtyCopy = qty;
qtyCopy += 1;
const order = { id: "A-1001", total: 500 };
const alias = order;
alias.total = 700; // mutation through the alias: one object, two names
console.log("values:", qty, qtyCopy, order.total);

// 2. === on objects compares identity (same object), not contents.
const twin = { id: "A-1001", total: 700 }; // same contents, another object
console.log("identity:", order === alias, order === twin);

// 3. Spread copies one level: nested objects stay shared (Chapter 1.3).
const draft = { id: "A-1002", lines: ["mug"] };
const copy = { ...draft };
copy.lines.push("cap");
console.log("spread:", draft.lines, draft === copy);

// 4. const by default: the binding cannot be reassigned, the object can change.
//    Use let only when the binding must change; avoid var (function-scoped).
const settings = { vatBps: 2000 };
settings.vatBps = 2100; // allowed: mutation, not reassignment
console.log("const object:", settings.vatBps);
// TDZ is about time: a read throws if it runs before `let total` has run,
// wherever the reading line is written.
function readTotal(): string {
  try {
    return String(total);
  } catch (error) {
    return String(error);
  }
}
console.log("tdz before:", readTotal());
let total = 0;
console.log("tdz after:", readTotal());

// 5. Lexical scope: a function looks names up where it is written, not where called.
const rate = 2000;
function vatFor(amount: number): number {
  return (amount * rate) / 10000;
}
function caller(): string {
  const rate = 2500; // shadows the outer rate inside caller only
  return `caller rate ${rate}; vatFor(5000) = ${vatFor(5000)}, so rate 2000`;
}
console.log("lexical:", caller());

// 6. A closure keeps the bindings of its scope; each call makes new bindings.
function createCounter(start: number): () => string {
  let next = start; // one binding per call of createCounter
  return () => `A-${next++}`;
}
const tenantA = createCounter(1001);
const tenantB = createCounter(1001);
console.log("closures:", tenantA(), tenantA(), tenantB());

// 7. Stale closure: a value copied once does not follow later changes.
//    Fixes: read the current value at call time, pass it as an argument,
//    or recreate the closure when the data changes.
let config = { vatBps: 2000 };
const capturedBps = config.vatBps;
const staleVat = (amount: number): number => (amount * capturedBps) / 10000;
const liveVat = (amount: number): number => (amount * config.vatBps) / 10000;
config = { vatBps: 2100 };
console.log("stale vs live:", staleVat(10000), liveVat(10000));

// 8. Tests: create fresh state in each test (call the factory inside the test),
//    never share a module-level counter; node:test with node:assert/strict.
const freshInTestOne = createCounter(1001);
const freshInTestTwo = createCounter(1001);
console.log("fresh per test:", freshInTestOne(), freshInTestTwo());
