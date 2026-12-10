// file: examples/1.11/conditional.mts
function revealType<T>(): void {}

type Status = "draft" | "placed" | "shipped";
type Order = { id: string; note: string | null };

// A conditional type: if T is assignable to U the result is X, otherwise Y.
type IsString<T> = T extends string ? true : false;
// infer E names the element type the compiler finds while matching the pattern.
type ElementOf<T> = T extends readonly (infer E)[] ? E : T;
// Exclude written out: members assignable to U become never and vanish.
type Without<T, U> = T extends U ? never : T;
// The brackets stop distribution: the whole union is tested at once.
type IsStringAll<T> = [T] extends [string] ? true : false;
type ToArray<T> = T extends unknown ? T[] : never;
type ToArrayAll<T> = [T] extends [unknown] ? T[] : never;

function load(id: string, retries: number): Promise<Order> {
  return Promise.resolve({ id, note: null });
}

revealType<IsString<"a">>();
revealType<IsString<string | number>>();
revealType<IsString<never>>();
revealType<IsStringAll<string | number>>();
revealType<ElementOf<string[]>>();
revealType<ToArray<string | number>>();
revealType<ToArrayAll<string | number>>();
revealType<Without<Status, "draft">>();
revealType<Exclude<Status, "draft">>();
revealType<Extract<Status, "draft" | "lost">>();
revealType<NonNullable<string | null | undefined>>();
revealType<ReturnType<typeof load>>();
revealType<Parameters<typeof load>>();
revealType<Awaited<ReturnType<typeof load>>>();
revealType<Awaited<Promise<Promise<number>>>>();
revealType<Awaited<Promise<number> | string>>();

console.log("types are erased: nothing above runs");
