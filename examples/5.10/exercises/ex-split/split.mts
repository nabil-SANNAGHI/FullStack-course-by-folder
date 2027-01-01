// file: examples/5.10/exercises/ex-split/split.mts
// Exercise: split the parameters of a Nest `log` call (Section 5.10.2). Edit `split`
// until `node examples/5.10/exercises/ex-split/check-split.mts` passes.
export interface Parts {
  context: string | undefined;
  stack: string | undefined;
  values: unknown[];
}

// Nest calls `(message, ...params)`. TODO: the last string is the context. A string
// before it is the stack. A lone string that holds a stack (a newline, spaces, then
// `at `) is the stack, with no context. Everything that is not a string is a value,
// in order. Do not change `params`.
export function split(params: readonly unknown[]): Parts {
  return { context: undefined, stack: undefined, values: [...params] };
}
