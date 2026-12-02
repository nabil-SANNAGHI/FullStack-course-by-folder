// file: examples/1.4/solutions/ex-quantity-demo.mts
// The starter's loop, run against the fixed parseQuantity
import { parseQuantity } from "./ex-quantity.mts";

const BONUS = 1; // every bulk order gets one free mug

for (const query of ["qty=2", "qty=2.5", "qty="]) {
  const params = new URLSearchParams(query);
  try {
    const quantity = parseQuantity(params.get("qty") ?? "");
    console.log(`${query.padEnd(8)} ordering ${quantity + BONUS} mugs`);
  } catch (error) {
    console.log(`${query.padEnd(8)} ${String(error)}`);
  }
}
