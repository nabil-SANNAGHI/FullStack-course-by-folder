// file: examples/1.11/mapped.mts
// revealType() does nothing at run time; tools/reveal.mts prints the type it is given.
function revealType<T>(): void {}
// Equal<A, B> is true only when each type is assignable to the other (Section 1.11.5).
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type Item = { readonly id: string; n?: number };

// Each type loops over the keys of T and writes one property per key.
type Opt<T> = { [K in keyof T]?: T[K] };
type Req<T> = { [K in keyof T]-?: T[K] };
type RO<T> = { readonly [K in keyof T]: T[K] };
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
// as: a key that maps to never is dropped.
type Strings<T> = { [K in keyof T as T[K] extends string ? K : never]: T[K] };
type Boxed<T> = { [K in keyof T]: { v: T[K] } };

revealType<Opt<Item>>();
revealType<Req<Item>>();
revealType<RO<Item>>();
revealType<Mutable<Item>>();
revealType<Strings<Item>>();
revealType<Boxed<[number, string]>>();
revealType<Pick<Item, "id">>();
revealType<Omit<Item, "id">>();
revealType<Record<"a" | "b", number>>();

// The built-in utility types behave like the hand-written ones.
const sameOpt: Equal<Opt<Item>, Partial<Item>> = true;
const sameReq: Equal<Req<Item>, Required<Item>> = true;
const sameRO: Equal<RO<Item>, Readonly<Item>> = true;

const patch: Partial<Item> = { n: 2 };
console.log(patch, sameOpt, sameReq, sameRO);
