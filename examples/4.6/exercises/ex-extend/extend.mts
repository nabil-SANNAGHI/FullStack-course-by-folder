// file: examples/4.6/exercises/ex-extend/extend.mts
// Exercise 3 (Sections 4.6.7 and 4.6.8): a child context over the current one.
// extendContext({ spanId: "s1" }, fn) runs fn with every field of the current frame
// plus the new ones; once fn is done, and for every other request, the parent frame
// is exactly what it was. Today the new fields are written into the parent.
import { AsyncLocalStorage } from "node:async_hooks";

export type Frame = Record<string, string>;

const storage = new AsyncLocalStorage<Frame>();

export function runFrame<T>(frame: Frame, fn: () => T): T {
  return storage.run(frame, fn);
}

export function currentFrame(): Frame | undefined {
  return storage.getStore();
}

export function extendContext<T>(fields: Frame, fn: () => T): T {
  const parent = storage.getStore();
  if (parent === undefined) return storage.run({ ...fields }, fn);
  Object.assign(parent, fields);
  return fn();
}
