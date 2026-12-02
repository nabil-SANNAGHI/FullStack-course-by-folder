// file: examples/1.1/var-loop.mts
const withVar: (() => number)[] = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i); // each function reads i when it is called
}
console.log("i after the loop:", i);
console.log("var:", withVar.map((read) => read()));

const withLet: (() => number)[] = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}
console.log("let:", withLet.map((read) => read()));
