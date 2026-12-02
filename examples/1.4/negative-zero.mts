// file: examples/1.4/negative-zero.mts
const rounded = Math.round(-0.4); // rounds to zero but keeps the minus sign: -0
console.log(rounded, String(rounded), 1 / rounded); // dividing by -0 gives -Infinity
console.log(rounded === 0, Object.is(rounded, 0), Object.is(rounded, -0));
