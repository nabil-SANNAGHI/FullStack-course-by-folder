// file: examples/1.8/cjs/require-settings.cts
// Mistake: require() is synchronous, so it cannot wait for settings.mts.
const settings: unknown = require("./settings.mts");

console.log(settings);
