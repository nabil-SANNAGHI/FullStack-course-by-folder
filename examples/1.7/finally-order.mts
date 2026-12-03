// file: examples/1.7/finally-order.mts
function f(): string {
  try {
    return "from try"; // the value is ready, but f has not returned yet
  } finally {
    console.log("f: finally runs before the caller gets the value");
  }
}

function g(): string {
  try {
    throw new Error("boom");
  } catch {
    // optional catch binding: no (error) when this code does not use the error
    return "from catch";
  } finally {
    console.log("g: cleanup");
  }
}

function counter(): number {
  let n = 1;
  try {
    return n; // the return value, 1, is fixed here
  } finally {
    n = 2; // changes the variable, not the value already being returned
    console.log(`n changed to ${n}`);
  }
}

console.log(f());
console.log(g());
console.log(counter());

for (let i = 1; i <= 3; i++) {
  try {
    if (i === 2) continue; // skips the next line, not the finally block
    console.log(`loop ${i}`);
  } finally {
    console.log(`loop finally ${i}`);
  }
}
