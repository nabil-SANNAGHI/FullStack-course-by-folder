// file: examples/2.4/broken/ref-callback-return.tsx
const nodes = new Map<string, HTMLInputElement | null>();

export function MugQuantity() {
  // The arrow body is an expression, so it returns what Map.set returns: the Map.
  return <input ref={(node) => nodes.set("mug", node)} />;
}
