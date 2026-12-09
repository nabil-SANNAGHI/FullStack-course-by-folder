// file: examples/1.11/broken/json-undefined.mts
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export const order: Json = { id: "A-1", note: undefined };
