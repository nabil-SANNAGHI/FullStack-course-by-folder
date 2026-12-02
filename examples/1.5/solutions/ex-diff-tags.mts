// file: examples/1.5/solutions/ex-diff-tags.mts
// Solution to "Independent: tag changes" (Section 1.5.9). No starter; this module only
// exports, and ex-diff-tags.test.mts tests it.
export interface TagDiff {
  readonly added: ReadonlySet<string>;
  readonly removed: ReadonlySet<string>;
  readonly kept: ReadonlySet<string>;
}

// The ES2025 Set methods return new sets and leave both inputs alone (Section 1.5.3)
export function diffTags(
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
): TagDiff {
  return {
    added: after.difference(before), // only in after
    removed: before.difference(after), // only in before
    kept: before.intersection(after), // in both
  };
}
