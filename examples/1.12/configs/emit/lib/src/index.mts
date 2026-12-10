// file: examples/1.12/configs/emit/lib/src/index.mts
import type { Box } from "./helper.mts";
export { double } from "./helper.mts";

export function box<T>(value: T): Box<T> {
  return { value };
}

export const label = "x";
