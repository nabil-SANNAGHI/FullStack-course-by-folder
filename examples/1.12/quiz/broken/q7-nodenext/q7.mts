// file: examples/1.12/quiz/broken/q7-nodenext/q7.mts
import stock from "./stock.json";
import checked from "./stock.json" with { type: "json" };
import { price } from "./price.mjs";
import { price as again } from "./price.js";

console.log(stock.rate, checked.rate, price, again);
