// file: examples/1.12/legacy/rates.d.mts
// Types only: the card for rates.mjs. Nothing here runs.
export type Region = "DE" | "FR" | "US";
export function rateBps(region: Region): number;
export function isRegion(text: string): text is Region;
