// file: examples/1.2/bind-rules.mts
function total(this: { taxBps: number }, a: number, b: number): number {
  return (a + b) * this.taxBps;
}

const bound = total.bind({ taxBps: 10 }); // a new function, this fixed forever
console.log("bound:", bound(1, 1), bound.name, bound.length);

const partial = total.bind({ taxBps: 1 }, 100); // also pre-fills a = 100
console.log("partial:", partial(5), partial.length);

const rebound = bound.bind({ taxBps: 100 }); // try to change this again
console.log("rebind:", rebound(1, 1), bound.call({ taxBps: 5 }, 1, 1));

// Math.max returns the largest of its arguments
console.log("max:", Math.max.apply(null, [3, 9, 2]), Math.max(...[3, 9, 2]));

const mug = {
  name: "Mug",
  describe() {
    return this.name;
  },
};
// map's second argument is the this for each call of the callback
console.log("map thisArg:", ["a"].map(mug.describe, mug));
