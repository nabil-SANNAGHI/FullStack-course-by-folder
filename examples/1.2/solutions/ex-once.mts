// file: examples/1.2/solutions/ex-once.mts
// Returns a wrapper that runs fn on its first call only.
export function once(fn: (orderId: string) => void): (orderId: string) => void {
  let called = false; // one binding per once() call (closure, Section 1.1.5)
  return (orderId) => {
    if (called) {
      return; // already sent: do nothing
    }
    called = true; // set before fn runs, so a call from inside fn is ignored too
    fn(orderId);
  };
}
