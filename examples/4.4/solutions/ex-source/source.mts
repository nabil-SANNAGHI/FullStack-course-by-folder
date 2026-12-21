// file: examples/4.4/solutions/ex-source/source.mts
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
      if (!this.push(this.produced)) return; // buffer full: wait for the next _read
    }
    this.push(null);
  }
}
