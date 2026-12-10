// file: examples/1.2/solutions/ex-sku-pipeline.mts
// A step takes text and returns new text (a generic pipe: Section 1.11.2).
export type TextStep = (text: string) => string;

// Left to right, as in pipe.mts (Section 1.2.6): pipe(f, g)(x) is g(f(x)).
export function pipe(...steps: readonly TextStep[]): TextStep {
  return (text) => steps.reduce((value, step) => step(value), text);
}

export const trim: TextStep = (text) => text.trim(); // drops outer spaces
export const toUpper: TextStep = (text) => text.toUpperCase(); // capital letters

// Partial application by closure: the tenant code is fixed now, the text comes later.
export function withPrefix(tenantCode: string): TextStep {
  return (text) => `${tenantCode}-${text}`;
}

export const normalizeSku = pipe(trim, toUpper, withPrefix("ACME"));

// JSON.stringify turns the string into JSON text, so quotes show the spaces.
console.log(JSON.stringify(normalizeSku("  mug-01 ")));
