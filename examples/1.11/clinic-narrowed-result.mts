// file: examples/1.11/clinic-narrowed-result.mts
function reveal(_value: unknown): void {}

type Ok<T> = { readonly ok: true; readonly value: T };
type Err<E> = { readonly ok: false; readonly error: E };
type Result<T, E> = Ok<T> | Err<E>;

function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

function map<T, U, E>(result: Result<T, E>, change: (value: T) => U): Result<U, E> {
  return result.ok ? ok(change(result.value)) : result;
}

// The declaration says Result<number, string>, but the assignment narrows it to Ok.
const declared: Result<number, string> = ok(1);
const lost = map(declared, (n) => String(n));
reveal(declared);
reveal(lost);

// The same value arriving through a parameter keeps its declared type.
function describe(result: Result<number, string>): Result<string, string> {
  const kept = map(result, (n) => String(n));
  reveal(kept);
  return kept;
}

// Or name the type arguments yourself: T, U and E in order.
const named = map<number, string, string>(declared, (n) => String(n));
reveal(named);

console.log(describe(declared), lost, named);
