// file: examples/5.7/exercises/ex-after-commit/events.mts
// Given (Section 5.7.14): a stand-in for "send an event". `emit` appends a line to
// `events` and notes how many orders the store held at that moment, through a probe
// that the check sets; an event sent too early shows `stored: 0`.
export const events: string[] = [];

let probe: () => number = () => -1;
export const setProbe = (count: () => number): void => {
  probe = count;
};

export function emit(text: string): void {
  events.push(`${text} (stored: ${probe()})`);
}
