// file: examples/1.11/broken/arity.mts
interface Box<T> {
  value: T;
}

export const missing: Box = { value: "mug" };
