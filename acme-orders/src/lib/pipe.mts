// file: acme-orders/src/lib/pipe.mts
// Function composition (Section 1.2.6), generic since Section 1.11.9: each step may
// change the type, and the compiler checks that every step accepts what the one before
// it returns.

// A step takes an input and returns an output; Out defaults to In (Section 1.11.3).
export type Step<In, Out = In> = (input: In) => Out;

// Left to right: pipe(f, g)(x) is g(f(x)). Overloads (Section 1.10.7) for steps of
// different types, tried in order, then one for a list of steps of one type, which
// is the form a spread `pipe(...steps)` needs. pipe() returns its input unchanged.
export function pipe<A, B>(first: Step<A, B>): Step<A, B>;
export function pipe<A, B, C>(first: Step<A, B>, second: Step<B, C>): Step<A, C>;
export function pipe<A, B, C, D>(
  first: Step<A, B>,
  second: Step<B, C>,
  third: Step<C, D>,
): Step<A, D>;
export function pipe<T>(...steps: readonly Step<T>[]): Step<T>;
export function pipe(
  ...steps: readonly Step<unknown, unknown>[]
): Step<unknown, unknown> {
  return (input) => steps.reduce((value, step) => step(value), input);
}
