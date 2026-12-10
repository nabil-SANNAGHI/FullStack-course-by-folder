// file: acme-orders/src/legacy/tax-rates.d.mts
// Types only: the declaration of tax-rates.mjs (Section 1.12.5). Nothing here runs,
// so the contract test in tax-rates.test.mts checks it against the real module.
export type Region = "US-CA" | "US-NY" | "DE" | "FR";
export declare const REGIONS: readonly Region[];
export declare function rateBps(region: Region): number;
export declare function isRegion(text: unknown): text is Region;
export declare function assertRegion(text: unknown): asserts text is Region;
