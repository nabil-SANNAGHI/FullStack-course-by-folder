// file: examples/1.1/module-state-counter.mts
let next = 1001; // module scope: one binding, shared by every importer

export function nextOrderNumber(tenantId: string): string {
  const number = `${tenantId}-${next}`;
  next += 1;
  return number;
}
