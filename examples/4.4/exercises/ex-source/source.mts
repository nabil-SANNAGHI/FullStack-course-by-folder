// file: examples/4.4/exercises/ex-source/source.mts
// Exercise 1 (Section 4.4.5): a Readable of numbers that obeys backpressure.
// Fix _read so it stops when push() returns false and continues on the next call.
import { Readable } from "node:stream";

export class Counter extends Readable {
  produced = 0;
  readonly #total: number;

  constructor(total: number, highWaterMark: number) {
    super({ objectMode: true, highWaterMark });
    this.#total = total;
  }

  override _read(): void {
    while (this.produced < this.#total) {
      this.produced += 1;
      this.push(this.produced); // the result of push() is ignored: that is the bug
    }
    this.push(null);
  }
}
