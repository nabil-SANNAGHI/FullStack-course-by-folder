// file: examples/1.1/closure-binding.mts
function makeGreeter(): () => string {
  let tenant = "acme"; // a binding in makeGreeter's scope
  const greet = (): string => `hello, ${tenant}`; // greet keeps the binding
  tenant = "globex"; // changed after greet was created
  return greet;
}

const greet = makeGreeter(); // makeGreeter has returned
console.log(greet()); // greet still reaches tenant and sees its latest value
