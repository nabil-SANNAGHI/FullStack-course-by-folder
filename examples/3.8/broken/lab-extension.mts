// file: examples/3.8/broken/lab-extension.mts
// Broken on purpose: copy it to acme-orders/web-next/test/ to see TS5097 (a .ts
// extension in an import path needs allowImportingTsExtensions, which web-next lacks).
import { proxy } from "../proxy.ts";

console.log(typeof proxy);
