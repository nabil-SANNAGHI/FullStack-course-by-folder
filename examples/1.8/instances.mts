// file: examples/1.8/instances.mts
import * as first from "./order/shared.mts";

// import() loads a module at run time; it returns a promise of the namespace object
// (Section 1.8.4). A string variable keeps tsc from resolving the query string.
const sameUrl: string = "./order/shared.mts";
const queryUrl: string = "./order/shared.mts?copy=2"; // a demo technique only
const again: unknown = await import(sameUrl);
const copy: unknown = await import(queryUrl); // a new URL, so a second module

console.log(first === again, first === copy);
