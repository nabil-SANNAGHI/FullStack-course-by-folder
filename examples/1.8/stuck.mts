// file: examples/1.8/stuck.mts
await new Promise(() => {}); // never settles: nothing will ever call resolve

console.log("never printed");
