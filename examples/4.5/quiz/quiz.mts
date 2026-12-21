// file: examples/4.5/quiz/quiz.mts
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";

const done = readFile("package.json").then(() => console.log("A promise"));
readFileSync("package.json");
console.log("B sync");
await done;
console.log("C after await");
