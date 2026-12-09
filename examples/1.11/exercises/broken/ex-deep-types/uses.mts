// file: examples/1.11/exercises/broken/ex-deep-types/uses.mts
import type { Ancestors, DeepPartial, Folder, Order } from "./types.mts";

// Meant to be allowed: the order may have no address yet.
export const noAddress: DeepPartial<Order> = { shipTo: null };
// Meant to be allowed: change one field of one line.
export const oneLine: DeepPartial<Order> = { lines: [{ sku: "MUG" }] };
export type Chain = Ancestors<Folder>;
