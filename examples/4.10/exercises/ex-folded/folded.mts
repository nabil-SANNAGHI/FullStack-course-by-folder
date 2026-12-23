// file: examples/4.10/exercises/ex-folded/folded.mts
// Exercise 3 (Sections 4.10.4, 4.10.12): a CPU profile as folded stacks, one line per
// call path that has self time: the function names from the first frame below
// `(root)` down to the frame, joined by ";", a space, and the self time in
// microseconds.
//  - A sample is charged the gap AFTER it: timeDeltas[i + 1] (the last sample gets 0).
//  - A path with no self time has no line; `(root)` is left out of every path; an
//    empty functionName is "(anonymous)"; one path met twice is one line, summed.
//  - The lines are in plain text order (a before b).
// `nodes[0]` is the root; `children` holds node ids. Today the result is empty.
export interface Node {
  readonly id: number;
  readonly callFrame: { readonly functionName: string };
  readonly children?: readonly number[];
}
export interface Profile {
  readonly nodes: readonly Node[];
  readonly samples: readonly number[]; // a node id per sample
  readonly timeDeltas: readonly number[]; // microseconds before each sample
}

export function foldedLines(profile: Profile): string[] {
  void profile;
  return [];
}
