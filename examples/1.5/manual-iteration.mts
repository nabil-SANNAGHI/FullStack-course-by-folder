// file: examples/1.5/manual-iteration.mts
const prices = [1, 2, 3];
// a fresh iterator; tsc: ArrayIterator<number> (lib names, see below)
const it = prices[Symbol.iterator]();
console.log(it.next()); // each call returns an iterator result { value, done }
console.log(it.next());
console.log(it.next());
console.log(it.next()); // nothing left: done is true from now on

// in: does the object (or its prototype) have this key? (Section 1.3.3)
console.log(Symbol.iterator in Map.prototype, Symbol.iterator in Object.prototype);
const thumbs = "A\u{1F44D}"; // "A" and a thumbs-up emoji (Section 1.4.6)
console.log([...thumbs].length, thumbs.length); // code points vs UTF-16 code units
const segments = new Intl.Segmenter("en", { granularity: "grapheme" }).segment(thumbs);
console.log(Symbol.iterator in segments, typeof segments[Symbol.iterator]);
