# Examples

Small, isolated, runnable examples, one folder per chapter (examples/1.1/,
examples/1.2/, ...). Each file is referenced by the book with a title comment such as
`// file: examples/1.1/closures.mts`.

- Run one: `node examples/1.1/closures.mts`; React (.tsx):
  `node --import tsx examples/2.1/first-component.tsx`
- Full instructions (solutions/, quiz/, broken/): see GUIDE.md at the repository root.
- Type-check all: `npm run typecheck:examples` (from the repository root)

Compiler options come from acme-orders/tsconfig.json (see course/decisions.md).
