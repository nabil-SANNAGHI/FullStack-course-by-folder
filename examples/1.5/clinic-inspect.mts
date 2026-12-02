// file: examples/1.5/clinic-inspect.mts
function* evens(): Generator<number, void, undefined> {
  for (let n = 0; n < 6; n += 2) yield n;
}

const it = evens();
console.log(it); // only the kind, no items
console.log([...it], [...it]); // spread consumes: the second copy is empty
console.log([...evens()]); // print from a fresh call instead

const counts = new Map([["placed", 2], ["draft", 1]]);
console.log([...counts]); // entries, in insertion order

// a logging wrapper shows what is pulled, and when
function* logged(source: Iterable<number>): Generator<number, void, undefined> {
  for (const item of source) {
    console.log("pulled", item);
    yield item;
  }
}
console.log(logged(evens()).take(1).toArray());

// "x is not iterable"? Ask whether the value has the method (Section 1.5.4)
const parsed: unknown = JSON.parse('{"items":[1]}');
const isObject = typeof parsed === "object" && parsed !== null;
// tsc allows in parsed after this check (narrowing, Chapter 1.10)
console.log(isObject && Symbol.iterator in parsed);
