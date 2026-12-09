// file: examples/1.10/broken/as-const-assign.mts
const config = { status: "draft", retries: 3 } as const;
config.retries = 4; // as const made the property readonly, for the compiler only
console.log(config.retries);
