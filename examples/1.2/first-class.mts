// file: examples/1.2/first-class.mts
function double(n: number): number {
  // function declaration: hoisted, callable before this line
  return n * 2;
}
const addOne = function (n: number): number {
  // function expression: a value assigned to a binding
  return n + 1;
};
const square = (n: number): number => n * n; // arrow function

const steps: ((n: number) => number)[] = [double, addOne, square]; // in an array
const ops = { twice: double }; // in an object property

function applyTwice(fn: (n: number) => number, value: number): number {
  return fn(fn(value)); // takes a function as an argument
}

function makeAdder(amount = 1): (n: number) => number {
  // amount = 1 is a default parameter: used when the argument is undefined
  return (n) => n + amount; // returns a function, a closure over amount
}

function runAll(value: number, ...fns: ((n: number) => number)[]): number[] {
  // ...fns is a rest parameter: the remaining arguments, collected in an array
  return fns.map((fn) => fn(value));
}

console.log("stored:", ops.twice(5));
console.log("array:", steps.map((step) => step(3)));
console.log("passed:", applyTwice(addOne, 5));
console.log("returned:", makeAdder(10)(5), makeAdder()(5));
console.log("rest:", runAll(4, double, square));
console.log("same function:", ops.twice === double);
