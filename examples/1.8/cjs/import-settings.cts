// file: examples/1.8/cjs/import-settings.cts
// Fix in the caller: import() returns a promise, so it can wait for the module.
import("./settings.mts").then((settings) => console.log("currency:", settings.currency));
