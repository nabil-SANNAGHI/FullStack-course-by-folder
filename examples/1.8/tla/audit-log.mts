// file: examples/1.8/tla/audit-log.mts
// Does not import config.mts, so it does not wait for it.
console.log("audit-log: ready");

export function audit(message: string): void {
  console.log(`audit: ${message}`);
}
