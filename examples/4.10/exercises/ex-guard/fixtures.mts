// file: examples/4.10/exercises/ex-guard/fixtures.mts
// Two fixtures for exercise 4 (Section 4.10.8): the same handler, leaky and fixed.
export class Record {
  readonly id: number;
  readonly payload = "x".repeat(1_024);
  constructor(id: number) {
    this.id = id;
  }
}

// Each call makes a `work(i)` with its own state: one request per call of `work`.
export type MakeWork = () => (i: number) => void;

export const leaky: MakeWork = () => {
  const kept: Record[] = [];
  return (i) => void kept.push(new Record(i)); // keeps every record
};

export const fixed: MakeWork = () => {
  const ring: Record[] = [];
  return (i) => void (ring[i % 10] = new Record(i)); // keeps the newest 10
};
