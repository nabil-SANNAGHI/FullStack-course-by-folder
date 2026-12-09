// file: examples/1.10/broken/satisfies-missing-key.mts
type Status = "draft" | "placed" | "cancelled";
const labels = { draft: "Draft", placed: "Placed" } satisfies Record<Status, string>;
console.log(labels.draft);
