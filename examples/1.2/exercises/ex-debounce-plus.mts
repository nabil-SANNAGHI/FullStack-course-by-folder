// Starter for the exercise "Challenge: debounce controls" (Section 1.2.10). Copy this
// file to examples/1.2/solutions/ex-debounce-plus.mts and extend it there.
// The debounce of Section 1.2.7, unchanged.
export function debounce(
  fn: (query: string) => void,
  waitMs: number,
): (query: string) => void {
  let timer: NodeJS.Timeout | undefined; // NodeJS.Timeout: Section 1.2.7
  return (query) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(query), waitMs);
  };
}

const search = debounce((query) => console.log(`search ${query}`), 50);
setTimeout(() => search("m"), 0);
setTimeout(() => search("mug"), 10); // 50 ms of quiet follow: runs once, with "mug"

// Wanted, but does not compile yet, because debounce returns a plain function:
//   search.cancel(); // the panel closes: drop the pending search
//   search.flush();  // Enter is pressed: run the pending search now
