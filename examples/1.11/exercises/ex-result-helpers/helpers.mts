// file: examples/1.11/exercises/ex-result-helpers/helpers.mts
// Starter for Guided 2 (Section 1.11.11): the Result type of Section 1.11.3 with the
// helpers `ok`, `err` and `map`. Nothing here prints; the demo is in helpers-demo.mts.
export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E = Error> = Ok<T> | Err<E>;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

export function map<T, U, E>(
  result: Result<T, E>,
  change: (value: T) => U,
): Result<U, E> {
  return result.ok ? ok(change(result.value)) : result;
}
