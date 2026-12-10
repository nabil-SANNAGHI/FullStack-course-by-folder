// file: examples/1.10/inference.mts
// reveal() does nothing at run time; examples/1.10/tools/reveal.mts reads its calls.
function reveal(_value: unknown): void {}

const a = "draft"; // const: the literal type "draft"
let b = "draft"; // let: widened to string, because b may hold another string later
const c = ["a", "b"]; // an array of strings may change: string[]
const d = ["a", "b"] as const; // as const freezes: a readonly tuple of two literals
const e = { status: "draft", n: 1 }; // properties are mutable: widened
const f: number = 5; // an annotation replaces the literal 5 with number
reveal(a);
reveal(b);
reveal(c);
reveal(d);
reveal(e);
reveal(f);
console.log(a, b, c, d, e, f);
