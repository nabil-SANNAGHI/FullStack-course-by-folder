// file: examples/5.2/lab-b-cursor.mts
// Prints a well-formed cursor: node examples/5.2/lab-b-cursor.mts <id> <position>.
// Anyone can build one; Lab B's service refuses it when the id is not the ref there.
import { encodeCursor } from "../../acme-orders/server/src/codec/cursor.mts";

const [, , id = "", position = "0"] = process.argv;
console.log(encodeCursor({ createdAtMs: Number(position), id }));
