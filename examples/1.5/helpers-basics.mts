// file: examples/1.5/helpers-basics.mts
function* naturals(): Generator<number, void, undefined> {
  for (let n = 0; ; n += 1) {
    console.log("pull", n); // logs each value the source hands out
    yield n; // infinite, so only a consumer that stops is safe
  }
}

const firstTwo = naturals() // the helpers live on Iterator.prototype
  .filter((n) => n % 2 === 0) // lazy: returns a new iterator, does no work yet
  .map((n) => n * 10) // lazy too
  .take(2); // lazy: stops after two items
console.log("built:", firstTwo); // an iterator prints only its kind
console.log(firstTwo.toArray()); // terminal: pulls until take is done

// Iterator.from wraps an iterable in an iterator that has the helpers
const middle = Iterator.from([1, 2, 3, 4, 5]).drop(1).take(2); // drop(1) skips one item
console.log(middle.toArray());

const stock = new Map([["MUG", 4], ["PEN", 0], ["CAP", 2]]);
const inStock = stock
  .entries() // a Map iterator of [sku, count] entries
  .filter(([, count]) => count > 0) // [, count] skips the key
  .map(([sku]) => sku)
  .toArray();
console.log(inStock);
