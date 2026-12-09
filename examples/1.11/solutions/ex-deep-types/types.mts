// file: examples/1.11/solutions/ex-deep-types/types.mts
export type Order = {
  id: string;
  lines: { sku: string; quantity: number }[];
  shipTo: { city: string; zip: string } | null;
};

// A conditional on a bare T is checked per union member, so `| null` survives.
// Arrays are handled first: an optional mark on array elements would add `undefined`.
export type DeepPartial<T> = T extends (infer E)[]
  ? DeepPartial<E>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type Folder = { name: string; parent: Folder };

// Seen counts the steps taken; the recursion stops after three.
export type Ancestors<T, Seen extends unknown[] = []> = Seen["length"] extends 3
  ? []
  : T extends { parent: infer P }
    ? [T, ...Ancestors<P, [...Seen, 0]>]
    : [];
