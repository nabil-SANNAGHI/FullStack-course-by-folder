// file: examples/5.10/exercises/ex-peer/peers.mts
// Exercise: a peer-range check (Section 5.10.9). Edit both functions until
// `node examples/5.10/exercises/ex-peer/check-peer.mts` passes.

// TODO: does `version` ("12.8.0") satisfy `range`? A range is alternatives split by
// `||`; an alternative is comparators split by spaces, and all must hold. A comparator
// is `^1.2.3` (from 1.2.3 up to, not including, 2.0.0), `~1.2.3` (up to 1.3.0),
// `>=1.2.3`, `<1.2.3`, or `1.2.3` alone (exactly that version). Compare numbers, not
// text: 12.10.0 is above 12.9.0. Majors from 1 up only. Throw a RangeError for
// anything else.
export function satisfies(range: string, version: string): boolean {
  void range;
  void version;
  return true;
}

// TODO: the names in `peers` (name -> range) whose installed version (name -> version)
// the range refuses, in the order of `peers`. A name that is not installed is skipped.
export function blockers(
  peers: Record<string, string>, installed: Record<string, string>,
): string[] {
  void peers;
  void installed;
  return [];
}
