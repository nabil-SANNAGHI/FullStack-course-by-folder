// file: examples/4.1/race.cts (CommonJS main)
setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
