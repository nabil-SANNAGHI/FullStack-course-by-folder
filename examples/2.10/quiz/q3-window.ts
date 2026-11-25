// file: examples/2.10/quiz/q3-window.ts
import { windowRange } from "../window-range.ts";

const list = { rowHeight: 40, viewportHeight: 400, count: 1000, overscan: 3 };
for (const scrollTop of [1000, 39990]) {
  const { first, last } = windowRange({ ...list, scrollTop });
  console.log(`scrollTop ${scrollTop}: first ${first}, last ${last}`);
}
