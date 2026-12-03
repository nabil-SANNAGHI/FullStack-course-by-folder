// file: examples/1.8/quiz/q4-counter.mts
export let visits = 0;

export default visits;

export function visit(): void {
  visits += 1;
}
