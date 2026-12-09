// file: examples/1.10/quiz/q1-inference.mts
function reveal(_value: unknown): void {} // read by the reveal tool

const a = "draft";
let b = "draft";
const c = ["draft", "placed"];
const d = ["draft", "placed"] as const;
const e = { status: "draft", lines: 2 };
const f = { status: "draft" } as const;
const g = e.lines > 1 ? "many" : 0;

reveal(a);
reveal(b);
reveal(c);
reveal(d);
reveal(e);
reveal(f);
reveal(g);
b = "placed";
