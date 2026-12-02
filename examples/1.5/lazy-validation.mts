// file: examples/1.5/lazy-validation.mts
function* pages(size: number): Generator<number, void, undefined> {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError(`bad size ${size}`); // stops it; error classes: Chapter 1.7
  }
  for (let start = 0; start < 6; start += size) yield start;
}

const late = pages(0); // no error yet: the body has not run
console.log("created", typeof late);
try {
  late.next(); // the check runs only now, far from the bad call
} catch (error) {
  console.log(String(error));
}

// fix: a plain function checks at once, then returns the generator object
function* pageStarts(size: number): Generator<number, void, undefined> {
  for (let start = 0; start < 6; start += size) yield start;
}
function pagesChecked(size: number): Generator<number, void, undefined> {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError(`bad size ${size}`);
  }
  return pageStarts(size);
}

try {
  pagesChecked(0);
} catch (error) {
  console.log("at the call:", String(error));
}
console.log([...pagesChecked(2)]);
