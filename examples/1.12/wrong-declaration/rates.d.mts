// file: examples/1.12/wrong-declaration/rates.d.mts
// Wrong on purpose: the JavaScript returns a number, the declaration says string.
export function rateBps(region: "DE" | "US"): string;
