// file: examples/1.2/arrow-this.mts
interface Counter {
  count: number;
  start(this: Counter): void;
  startRegular(this: Counter): void;
}

const counter: Counter = {
  count: 0,
  start() {
    // (x) => body: an arrow has no this of its own; it uses start's this
    [1, 2].forEach(() => {
      this.count += 1;
    });
    console.log("arrow:", this.count);
  },
  startRegular() {
    // a regular function gets its own this, set by how forEach calls it
    [1, 2].forEach(function (this: Counter) {
      this.count += 1;
    });
  },
};

counter.start();
try {
  counter.startRegular();
} catch (error) {
  console.log("regular:", String(error));
}
