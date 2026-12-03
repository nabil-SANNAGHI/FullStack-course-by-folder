// file: examples/1.8/solutions/ex-cycle/customers.mts
import { DEFAULT_COUNTRY } from "./defaults.mts";
import { taxLabel } from "./tax.mts"; // customers -> tax -> defaults: no way back

export { DEFAULT_COUNTRY }; // re-exported: existing importers keep working

export function describeCustomer(name: string, country = DEFAULT_COUNTRY): string {
  return `${name} (${country}, ${taxLabel(country)})`;
}
