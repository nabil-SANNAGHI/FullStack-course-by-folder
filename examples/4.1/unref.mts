// file: examples/4.1/unref.mts
const kept = process.argv[2] !== "unref";
const timer = setTimeout(() => console.log("timer ran"), 200);
if (!kept) timer.unref();
process.on("beforeExit", () => console.log("beforeExit"));
console.log("main module done");
