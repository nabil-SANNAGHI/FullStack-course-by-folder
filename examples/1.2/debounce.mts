// file: examples/1.2/debounce.mts
// Returns a wrapper that calls fn only after waitMs pass with no new call.
export function debounce(
  fn: (query: string) => void,
  waitMs: number,
): (query: string) => void {
  // NodeJS.Timeout: the type of the handle Node's setTimeout returns.
  let timer: NodeJS.Timeout | undefined; // shared by every call of the wrapper
  return (query) => {
    clearTimeout(timer); // cancel the pending call (undefined: nothing to cancel)
    timer = setTimeout(() => fn(query), waitMs); // call fn about waitMs from now
  };
}
