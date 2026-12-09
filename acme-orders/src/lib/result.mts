// file: acme-orders/src/lib/result.mts
// The Result type of Section 1.7.4 as one generic type (Sections 1.11.2 and 1.11.3):
// an operation that can fail on purpose returns Ok with a value or Err with an error,
// and the caller checks `ok` before reading either (narrowing: Section 1.10.5).

export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
// E defaults to Error, so Result<number> means Result<number, Error>.
export type Result<T, E = Error> = Ok<T> | Err<E>;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

// Changes the value of an Ok; an Err passes through untouched.
export function map<T, U, E>(
  result: Result<T, E>,
  change: (value: T) => U,
): Result<U, E> {
  return result.ok ? ok(change(result.value)) : result;
}

// Like map, but `next` itself returns a Result, so a second step may fail.
export function andThen<T, U, E>(
  result: Result<T, E>,
  next: (value: T) => Result<U, E>,
): Result<U, E> {
  return result.ok ? next(result.value) : result;
}

// NoInfer (Section 1.11.8): only `result` decides T, so a fallback outside T, such as
// "shipped" for a Result<"draft" | "placed">, is an error instead of widening T.
export function unwrapOr<T, E>(result: Result<T, E>, fallback: NoInfer<T>): T {
  return result.ok ? result.value : fallback;
}

// Runs `run` and turns a throw into an Err. The error is `unknown`: anything can be
// thrown (Section 1.7.3).
export function attempt<T>(run: () => T): Result<T, unknown> {
  try {
    return ok(run());
  } catch (error: unknown) {
    return err(error);
  }
}
