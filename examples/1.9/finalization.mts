// file: examples/1.9/finalization.mts
// The callback receives the held value (here a string), never the collected object.
const registry = new FinalizationRegistry<string>((held) => {
  console.log(`handle ${held} was never closed`); // timing is not guaranteed
});

const handle = { id: "h-1" };
const token = {}; // any object (or non-registered symbol) can be the unregister token
registry.register(handle, handle.id, token); // register(target, held value, token)
console.log("first unregister:", registry.unregister(token));
console.log("second unregister:", registry.unregister(token));
