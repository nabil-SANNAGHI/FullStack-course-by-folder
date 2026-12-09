// file: examples/1.10/solutions/ex-overloads.mts
export interface Row {
  readonly id: string;
  readonly name: string;
}

const rows = new Map<string, Row>([
  ["a", { id: "a", name: "Mug" }],
  ["b", { id: "b", name: "Pen" }],
]);

export function lookup(id: string): Row | undefined;
export function lookup(ids: readonly string[]): Row[];
export function lookup(query: string | readonly string[]): Row | undefined | Row[] {
  if (typeof query === "string") return rows.get(query);
  const found: Row[] = [];
  for (const id of query) {
    const row = rows.get(id);
    if (row !== undefined) found.push(row);
  }
  return found;
}
