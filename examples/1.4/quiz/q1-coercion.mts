// file: examples/1.4/quiz/q1-coercion.mts
// JSON.parse returns any (Section 1.3.3), so tsc lets every operator through
const body = JSON.parse('{"qty":"5"}');
console.log(body.qty + 1, body.qty - 1);

const loose = (a: unknown, b: unknown): boolean => a == b; // == on any two values
console.log(loose([], false), loose(null, 0), Boolean("0"));
