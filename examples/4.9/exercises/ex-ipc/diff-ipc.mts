// file: examples/4.9/exercises/ex-ipc/diff-ipc.mts
// Exercise 2 (Section 4.9.5): send `value` to echo-child.mts (a forked child) once with
// serialization "json" and once with "advanced", and report, per mode, the keys of
// `value` whose copy that came back is not the same: the key is missing, or the value is
// not equal by node:util isDeepStrictEqual. Keys keep the order of `value`. No child may be
// left running when the promise settles; an echo that takes over 5 s rejects.
// Today it reports that nothing changed. Fix it.
export type Changed = { json: string[]; advanced: string[] };

export async function diffIpc(value: Record<string, unknown>): Promise<Changed> {
  void value;
  return { json: [], advanced: [] };
}
