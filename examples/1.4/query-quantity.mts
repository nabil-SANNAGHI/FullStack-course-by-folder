// file: examples/1.4/query-quantity.mts
// URLSearchParams parses a query string, the "?qty=2&code=" part of a URL
const params = new URLSearchParams("qty=2&code=");
const qty = params.get("qty") ?? ""; // get gives a string or null; ?? swaps null for ""
console.log(qty + 1, Number(qty) + 1); // + with a string concatenates

function parseQuantity(text: string): number | undefined {
  const trimmed = text.trim();
  if (trimmed === "") return undefined; // Number("") is 0, so "" means "not given"
  const value = Number(trimmed); // explicit conversion
  // Number.isNaN does not convert first; the global isNaN("abc") is true
  // throw stops the function; error classes are Chapter 1.7
  if (Number.isNaN(value)) throw new RangeError(`not a number: "${text}"`);
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`not a positive whole quantity: "${text}"`);
  }
  return value;
}

for (const text of ["2", "", "2.5", "12px", " 3 "]) {
  try {
    console.log(JSON.stringify(text), parseQuantity(text));
  } catch (error) {
    console.log(JSON.stringify(text), String(error));
  }
}

// a domain object that refuses silent arithmetic
class Price {
  readonly #cents: number; // integer cents (minor units, Section 1.4.5)
  readonly #currency: string;

  constructor(cents: number, currency: string) {
    this.#cents = cents;
    this.#currency = currency;
  }

  [Symbol.toPrimitive](hint: "number" | "string" | "default"): string {
    if (hint === "string") return `${this.#currency} ${this.#cents}`;
    throw new TypeError(`refusing to turn ${this.#currency} money into a number`);
  }
}

const price = new Price(1999, "USD");
console.log(`${price}`, String(price));
try {
  console.log(Number(price));
} catch (error) {
  console.log(String(error));
}
