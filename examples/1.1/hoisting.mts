// file: examples/1.1/hoisting.mts
// Runs read() and prints its value, or the error it throws.
function show(label: string, read: () => unknown): void {
  try {
    console.log(label, read());
  } catch (error) {
    console.log(label, String(error));
  }
}

show("function:", () => greet("acme-demo")); // declared further down
show("var:", () => legacyRate); // the binding exists and holds undefined
show("let:", () => total); // the binding exists but is not initialized
show("const:", () => sayLater()); // a const holding an arrow function

function greet(tenantId: string): string {
  return `hello, ${tenantId}`;
}
var legacyRate = 2000;
let total = 5;
const sayLater = (): string => "later";

show("after:", () => [legacyRate, total, sayLater()]);
show("on globalThis:", () => "legacyRate" in globalThis); // module-level var
