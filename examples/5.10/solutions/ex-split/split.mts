// file: examples/5.10/solutions/ex-split/split.mts
// Solution of examples/5.10/exercises/ex-split/split.mts: the parameters after the
// message of a Nest `log` or `error` call (Section 5.10.2).
export interface Parts {
  context: string | undefined;
  stack: string | undefined;
  values: unknown[];
}

const STACK = /\n\s+at /;

export function split(params: readonly unknown[]): Parts {
  const strings = params.filter((p): p is string => typeof p === "string");
  const values = params.filter((p) => typeof p !== "string");
  if (strings.length >= 2) {
    return { context: strings.at(-1), stack: strings.at(-2), values };
  }
  const only = strings[0];
  if (only !== undefined && STACK.test(only)) {
    return { context: undefined, stack: only, values };
  }
  return { context: only, stack: undefined, values };
}
