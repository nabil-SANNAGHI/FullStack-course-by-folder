// file: examples/4.6/solutions/ex-extend/extend.mts
// Exercise 3 (Sections 4.6.7 and 4.6.8): run a callback with a new frame that is a
// copy of the parent plus the new fields; the parent object is never written.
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
  return storage.run({ ...storage.getStore(), ...fields }, fn);
}
