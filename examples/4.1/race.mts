// file: examples/4.1/race.mts (ES module main)
setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
