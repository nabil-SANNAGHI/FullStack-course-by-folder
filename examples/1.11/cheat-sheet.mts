// file: examples/1.11/cheat-sheet.mts
// Chapter 1.11 on one page. Run: node examples/1.11/cheat-sheet.mts
// Node.js erases every type, so the output shows run-time facts only. A line such as
// `const x: Equal<A, B> = true;` compiles only while the claim holds; a line under
// "@ts-expect-error" must fail to compile. `npm run typecheck:examples` checks both.
// The same errors without the comments: examples/1.11/broken/cheat-sheet-errors.mts.
// Equal<A, B>: each type assignable to the other; brackets stop distribution (rule 5).
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// 1. Make a function generic when two places must agree on a type. The compiler infers
//    T from the arguments. With nothing to infer from, write the argument yourself.
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
function pair<T>(left: T, right: T): [T, T] {
  return [left, right];
}
const one = first([1, 2]);
const none = first<string>([]);
const t1: Equal<typeof one, number | undefined> = true;
const t2: Equal<typeof none, string | undefined> = true;
// @ts-expect-error TS2345: the first argument fixes T as string
const mixed = pair("a", 1);
// A type is not a value: the run-time function knows its name and parameter count only.
console.log("1:", first.name, first.length, one, none, t1, t2, mixed);

// 2. Constrain with extends (T must be assignable to the bound); default with =.
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}
type Box<T = string> = { value: T };
const word = longest("ab", "c");
const list = longest([1], [2, 3]);
const defaulted: Box = { value: "text" };
const t3: Equal<typeof word, "ab" | "c"> = true;
const t4: Equal<typeof list, number[]> = true;
const t5: Equal<typeof defaulted, Box<string>> = true;
console.log("2:", word, list, defaulted.value, t3, t4, t5);

// 3. K extends keyof T ties a key to its object; T[K] is that property's type. Derive
//    types from values with typeof and as const instead of writing them twice.
function get<T, K extends keyof T>(source: T, key: K): T[K] {
  return source[key];
}
const STATUSES = ["draft", "placed", "shipped"] as const;
type Status = (typeof STATUSES)[number];
const prices = { MUG: 1200, TEE: 1800 };
const price = get(prices, "TEE");
const t6: Equal<Status, "draft" | "placed" | "shipped"> = true;
const t7: Equal<typeof price, number> = true;
const t8: Equal<keyof typeof prices, "MUG" | "TEE"> = true;
console.log("3:", STATUSES.length, price, t6, t7, t8);

// 4. A conditional type is a type-level if. Over a bare T and a union it applies to
//    each member; [T] extends [U] tests the union whole. infer names a part it matches.
type IsString<T> = T extends string ? true : false;
type IsStringAll<T> = [T] extends [string] ? true : false;
type ElementOf<T> = T extends readonly (infer E)[] ? E : T;
function load(id: string, retries: number): Promise<{ id: string }> {
  return Promise.resolve({ id: `${id}${retries}` });
}
const t9: Equal<IsString<string | number>, boolean> = true;
const t10: Equal<IsStringAll<string | number>, false> = true;
const t11: Equal<ElementOf<string[]>, string> = true;
const t12: Equal<Exclude<Status, "draft">, "placed" | "shipped"> = true;
const t13: Equal<Awaited<ReturnType<typeof load>>, { id: string }> = true;
const t14: Equal<Parameters<typeof load>, [id: string, retries: number]> = true;
console.log("4:", t9, t10, t11, t12, t13, t14);

// 5. A mapped type loops over keys; Partial, Pick and Record are mapped types.
type Item = { readonly id: string; n?: number };
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
const t15: Equal<Mutable<Item>, { id: string; n?: number }> = true;
const t16: Equal<Pick<Item, "id">, { readonly id: string }> = true;
const t17: Equal<Record<"a" | "b", number>, { a: number; b: number }> = true;
console.log("5:", t15, t16, t17);

// 6. A template literal type makes a string convention checkable.
type EventName = `order.${Status}`;
const t18: Equal<EventName, "order.draft" | "order.placed" | "order.shipped"> = true;
console.log("6:", t18);

// 7. Recursive types are allowed up to a depth limit: 999 steps compile, 1000 do not.
type Count<N extends number, A extends unknown[] = []> = A["length"] extends N
  ? A["length"]
  : Count<N, [...A, unknown]>;
const t19: Equal<Count<999>, 999> = true;
// @ts-expect-error TS2589: 1000 steps is past the limit
type TooDeep = Count<1000>;
const deep: TooDeep | null = null;
console.log("7:", t19, deep);

// 8. in and out document variance. A const type parameter keeps literals. NoInfer
//    stops one argument from being a source for T.
interface Source<out T> {
  get(): T;
}
type Animal = { name: string };
type Dog = Animal & { bark(): string };
const dog: Dog = { name: "Rex", bark: () => "woof" };
const dogSource: Source<Dog> = { get: () => dog };
const animalSource: Source<Animal> = dogSource;
function tuple<const T extends readonly unknown[]>(...items: T): T {
  return items;
}
function setStatus<T extends string>(allowed: readonly T[], status: NoInfer<T>): T {
  return allowed.includes(status) ? status : (allowed[0] ?? status);
}
const letters = tuple("a", 1);
const t20: Equal<typeof letters, readonly ["a", 1]> = true;
const chosen = setStatus(["draft", "placed"], "placed");
// @ts-expect-error TS2345: "shipped" is not one of the allowed values
const refused = setStatus(["draft", "placed"], "shipped");
console.log("8:", animalSource.get().name, letters, t20, chosen, refused);

// 9. Run-time use: a typed event bus and a Result. The types check the call sites;
//    nothing checks data that arrives from outside at run time (Section 1.12.7).
class EventBus<Events extends object> {
  readonly #handlers: { [K in keyof Events]?: ((payload: Events[K]) => void)[] } = {};
  on<K extends keyof Events>(name: K, handler: (payload: Events[K]) => void): void {
    (this.#handlers[name] ??= []).push(handler);
  }
  emit<K extends keyof Events>(name: K, payload: Events[K]): number {
    const handlers = this.#handlers[name] ?? [];
    for (const handler of handlers) handler(payload);
    return handlers.length;
  }
}
type Ok<T> = { readonly ok: true; readonly value: T };
type Err<E> = { readonly ok: false; readonly error: E };
type Result<T, E = Error> = Ok<T> | Err<E>;
function parseQuantity(text: string): Result<number> {
  const quantity = Number(text);
  return Number.isInteger(quantity) && quantity > 0
    ? { ok: true, value: quantity }
    : { ok: false, error: new Error(`bad quantity: ${text}`) };
}
const bus = new EventBus<{ "order.placed": { id: string }; "order.shipped": string }>();
bus.on("order.placed", (payload) => console.log("9: placed", payload.id));
// @ts-expect-error TS2345: "order.shiped" is a typo, not a key of the events type
bus.emit("order.shiped", "A-1");
const placed = bus.emit("order.placed", { id: "A-1" });
console.log("9:", placed, bus.emit("order.shipped", "A-1"));
for (const text of ["3", "x"]) {
  const result = parseQuantity(text);
  console.log("9:", result.ok ? `quantity ${result.value}` : result.error.message);
}
