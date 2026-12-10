// file: examples/1.12/configs/emit/lib/consumer/main.mts
import { box } from "emit-lib";

const b = box(21);
const n: string = b.value;
console.log(n);
