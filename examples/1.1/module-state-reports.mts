// file: examples/1.1/module-state-reports.mts
import { nextOrderNumber } from "./module-state-counter.mts";

// A second importer of the counter module, standing in for another tenant's code path.
export function placeGlobexOrder(): string {
  return nextOrderNumber("globex");
}
