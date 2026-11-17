# Examples

Small, isolated, runnable examples, one folder per chapter (examples/1.1/,
examples/1.2/, ...). Each file is referenced by the book with a title comment such as
`// file: examples/1.1/closures.mts`.

- Run one: `node examples/1.1/closures.mts`
- Type-check all: `npm run typecheck:examples` (from the repository root)

Compiler options come from acme-orders/tsconfig.json (see course/decisions.md).
