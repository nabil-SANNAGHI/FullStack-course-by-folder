// file: examples/1.12/wrong-declaration/use.mts
import { rateBps } from "./rates.mjs";

const text: string = rateBps("DE");
console.log(text.toUpperCase());
