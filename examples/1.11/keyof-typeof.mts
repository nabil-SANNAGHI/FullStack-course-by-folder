// file: examples/1.11/keyof-typeof.mts
// reveal() and revealType() do nothing at run time; examples/1.11/tools/reveal.mts
// prints the types they are given.
function reveal(_value: unknown): void {}
function revealType<T>(): void {}

// The list of names exists once, as data; the union type is derived from it.
const STATUSES = ["draft", "placed", "shipped", "cancelled"] as const;
type Status = (typeof STATUSES)[number];

const prices = { MUG: 1200, TEE: 1800 };
type Sku = keyof typeof prices;

type Row = { id: string; lines: { sku: string; quantity: number }[] };

// K must be one of the property names of T; the result is the type of that property.
function get<T, K extends keyof T>(source: T, key: K): T[K] {
  return source[key];
}

class Order {
  id = "A-1001";
}

revealType<Status>();
revealType<Sku>();
revealType<keyof Record<string, number>>();
revealType<Row["lines"][number]["sku"]>();
revealType<Row["id" | "lines"]>();
revealType<keyof ({ a: 1; b: 2 } | { a: 3; c: 4 })>();
revealType<typeof Order>();
revealType<Order>();
reveal(get(prices, "MUG"));
reveal(get({ id: "a", n: 1 }, "id"));
revealType<keyof { [k: string]: number }>();

console.log(STATUSES.length, get(prices, "TEE"), new Order().id);
