// file: examples/5.7/exercises/ex-tenant-test/tenant-test.mts
// Exercise: the test that kills a missing `WHERE tenant = ?` (Section 5.7.5).
import type { Make } from "./variants.mts";

// 1. Write `isolated(make)`: true when the adapter that `make` builds keeps tenants
//    apart, false when it leaks. `make` takes the function that says whose data a call
//    is for: keep the current tenant in a variable, and change it between calls. Use
//    a fresh adapter per call, two tenants that share no prefix, and a pair where one
//    id starts with the other ("t-a" and "t-ab"). The check passes the correct adapter
//    (true) and each of the four faulty ones of variants.mts (false).
export async function isolated(make: Make): Promise<boolean> {
  void make;
  return true;
}
