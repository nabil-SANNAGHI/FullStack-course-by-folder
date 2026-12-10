// file: examples/1.12/broken/import-type/typeimport.mts
// Section 1.12.4: Row is a type, imported without the type keyword.
import { label, Row } from "./row.mts";

const row: Row = { sku: label };
console.log(row.sku);
