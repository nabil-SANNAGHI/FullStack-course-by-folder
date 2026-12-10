// file: examples/1.11/solutions/ex-result-helpers/helpers.mts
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

// Changes the error of an Err; an Ok passes through untouched.
export function mapError<T, E, F>(
  result: Result<T, E>,
  change: (error: E) => F,
): Result<T, F> {
  return result.ok ? result : err(change(result.error));
}

// All values, or the first error.
export function all<T, E>(results: readonly Result<T, E>[]): Result<T[], E> {
  const values: T[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    values.push(result.value);
  }
  return ok(values);
}
