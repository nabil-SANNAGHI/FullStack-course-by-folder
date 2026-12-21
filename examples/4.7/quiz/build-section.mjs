// file: examples/4.7/quiz/build-section.mjs
// Splices examples/4.7/quiz/quiz.mts into a section template at @@QUIZ@@, so the
// printed block equals the file. Usage: node build-section.mjs section-template.md out.md
import { readFileSync, writeFileSync } from "node:fs";

const [template, out] = process.argv.slice(2);
const code = readFileSync("examples/4.7/quiz/quiz.mts", "utf8").trimEnd();
writeFileSync(out, readFileSync(template, "utf8").replace("@@QUIZ@@", () => code));
