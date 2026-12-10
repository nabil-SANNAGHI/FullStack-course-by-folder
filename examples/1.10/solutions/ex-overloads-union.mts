// file: examples/1.10/solutions/ex-overloads-union.mts
export interface Row {
  readonly id: string;
  readonly name: string;
}

const rows = new Map<string, Row>([["a", { id: "a", name: "Mug" }]]);

export function lookup(id: string): Row | undefined;
export function lookup(ids: readonly string[]): Row[];
export function lookup(query: string | readonly string[]): Row | undefined | Row[];
export function lookup(query: string | readonly string[]): Row | undefined | Row[] {
  if (typeof query === "string") return rows.get(query);
  return query.flatMap((id) => rows.get(id) ?? []);
}
