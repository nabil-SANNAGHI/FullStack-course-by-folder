// file: examples/1.2/arrow-what-ifs.mts
const store = {
  name: "acme",
  makeArrow() {
    return () => this.name; // this is fixed to makeArrow's this
  },
};
const arrow = store.makeArrow(); // called on store, so the arrow keeps store
const other = { name: "other" };
console.log("call:", arrow.call(other), "apply:", arrow.apply(other, []));
console.log("bind:", arrow.bind(other)());

function sum(a: number, b: number): number {
  // arguments: array-like list of the call's arguments (regular functions only)
  const count = () => arguments.length; // the arrow reads sum's arguments
  return a + b + count();
}
console.log("arguments:", sum(10, 20));

interface Tally {
  count: number;
  run(this: Tally): void;
}

const selfTally: Tally = {
  count: 0,
  run() {
    const self = this; // the pre-arrow pattern: copy this into an ordinary binding
    [1, 2].forEach(function () {
      self.count += 1;
    });
    console.log("self:", self.count);
  },
};
selfTally.run();

const thisArgTally: Tally = {
  count: 0,
  run() {
    [1, 2].forEach(function (this: Tally) {
      this.count += 1;
    }, this); // forEach's second argument becomes the callback's this
    console.log("thisArg:", this.count);
  },
};
thisArgTally.run();
