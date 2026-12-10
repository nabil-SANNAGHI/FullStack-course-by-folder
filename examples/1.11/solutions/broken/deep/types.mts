// file: examples/1.11/exercises/broken/ex-deep-types/types.mts
// Starter for Challenge 1 (Section 1.11.11). Both helpers are meant to work at every
// depth of a type, and both are wrong.
export type Order = {
  id: string;
  lines: { sku: string; quantity: number }[];
  shipTo: { city: string; zip: string } | null;
};

// Meant: every property at every depth becomes optional.
export type DeepPartial<T> = {
  [K in Extract<keyof T, string>]?: DeepPartial<T[K]>;
};

export type Folder = { name: string; parent: Folder };

// Meant: the folders above T, nearest first, as a tuple.
export type Ancestors<T> = T extends { parent: infer P } ? [T, ...Ancestors<P>] : [];
