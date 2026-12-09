// file: examples/1.11/result.mts
function reveal(_value: unknown): void {}

type Ok<T> = { readonly ok: true; readonly value: T };
type Err<E> = { readonly ok: false; readonly error: E };
// Two type parameters; E has a default, so Result<number> means Result<number, Error>.
type Result<T, E = Error> = Ok<T> | Err<E>;

function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

function parseQuantity(text: string): Result<number> {
  const quantity = Number(text);
  return Number.isInteger(quantity) && quantity > 0
    ? ok(quantity)
    : err(new Error(`bad quantity: ${text}`));
}

for (const text of ["3", "x"]) {
  const result = parseQuantity(text);
  reveal(result);
  if (result.ok) {
    reveal(result.value);
    console.log("quantity", result.value);
  } else {
    console.log(result.error.message);
  }
}
