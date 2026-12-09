// file: examples/1.10/as-const-runtime.mts
// `as const` narrows the type; it does not freeze the object while the program runs.
const config = { status: "draft", retries: 3 } as const;
console.log(Object.isFrozen(config));

const loose = config as unknown as { status: string; retries: number };
loose.retries = 4; // the compiler allows this view; the object really changes
console.log(config.retries);
