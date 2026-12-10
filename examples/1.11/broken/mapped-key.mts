// file: examples/1.11/broken/mapped-key.mts
type Status = "draft" | "placed" | "shipped";

export const statusLabels: Record<Status, string> = {
  draft: "Being edited",
  placed: "Waiting for stock",
};
