// file: examples/1.12/augment.mts
import type { Row } from "./augment-base.mts";

declare module "./augment-base.mts" {
  interface Row {
    readonly note?: string;
  }
}

declare global {
  interface Array<T> {
    last(): T | undefined;
  }
}

const row: Row = { sku: "TEE", note: "hi" };
console.log(row.note);
console.log([1, 2].last());
