// file: examples/1.11/quiz/q5-conditional.mts
function revealType<T>(): void {}

type Each<T> = T extends string ? "text" : "other";
type Whole<T> = [T] extends [string] ? "text" : "other";

revealType<Each<"a" | 1>>();
revealType<Whole<"a" | 1>>();
revealType<Each<never>>();
revealType<Whole<never>>();
