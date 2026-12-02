// file: examples/1.3/logging-proxy.mts
const line = { sku: "MUG", quantity: 2 };

// the second argument is the handler: an object holding the traps
const logged = new Proxy(line, {
  // runs on every property read; key is a string or a symbol (Chapter 1.4)
  get(target, key, receiver) {
    console.log(`get ${String(key)}`); // String turns either kind of key into text
    return Reflect.get(target, key, receiver); // the default read
  },
});

console.log(logged.sku);
console.log(Object.keys(logged)); // no ownKeys trap: forwarded to the target
console.log(logged); // inspecting a proxy runs no trap
