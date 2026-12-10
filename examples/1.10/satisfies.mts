// file: examples/1.10/satisfies.mts
function reveal(_value: unknown): void {}

type Status = "draft" | "placed" | "cancelled";
type Width = string | number;
// Record<Status, Width>: an object type with one property per member of Status, each
// of type Width (Section 1.11.6 builds it). Sizes is only a short name for it.
type Sizes = Record<Status, Width>;

const annotated: Sizes = { draft: 120, placed: "10em", cancelled: 0 };
const asserted = { draft: 120, placed: "10em" } as Sizes; // a key is missing: no error
const checked = { draft: 120, placed: "10em", cancelled: 0 } satisfies Sizes;
const frozen = { draft: 120, placed: "10em", cancelled: 0 } as const satisfies Sizes;

reveal(annotated.draft);
reveal(checked.draft);
reveal(checked);
reveal(frozen.draft);
console.log(asserted.cancelled, checked.draft.toFixed(1));
