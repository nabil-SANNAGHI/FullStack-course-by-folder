// file: examples/1.8/exercises/ex-cycle/customers.mts
import { taxLabel } from "./tax.mts"; // customers -> tax -> orders -> customers

export const DEFAULT_COUNTRY = "DE";

export function describeCustomer(name: string, country = DEFAULT_COUNTRY): string {
  return `${name} (${country}, ${taxLabel(country)})`;
}
