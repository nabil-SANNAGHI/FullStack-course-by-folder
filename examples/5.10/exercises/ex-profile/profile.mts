// file: examples/5.10/exercises/ex-profile/profile.mts
// Exercise: read a `--cpu-prof` profile and name the package (Section 5.10.7). Edit
// both functions until `node examples/5.10/exercises/ex-profile/check-profile.mts`
// passes.
export interface CpuProfile {
  nodes: { id: number; callFrame: { url: string } }[];
  samples: number[]; // the node each sample was taken in
  timeDeltas: number[]; // microseconds before each sample
}

// TODO: add each sample's time delta to the bucket of its node's `url`. A url with
// `node_modules/<package>/` (`@scope/name` for a scoped one) is that package; `node:`
// is "node internals"; "" is "(native, gc, idle)"; any other is "this program". A
// sample whose id has no node counts as "", and one with no delta adds nothing. Sort
// by time, largest first; equal times by name with `<` (code-unit order).
export function selfTime(profile: CpuProfile): [string, number][] {
  void profile;
  return [];
}

// TODO: the bucket that leads among the real packages, or undefined when there is none.
export function culprit(profile: CpuProfile): string | undefined {
  void profile;
  return undefined;
}
