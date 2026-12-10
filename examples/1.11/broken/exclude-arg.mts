type Status = "draft" | "placed" | "shipped";

export function advance(status: Exclude<Status, "draft">): string {
  return status;
}

export const next = advance("draft");
