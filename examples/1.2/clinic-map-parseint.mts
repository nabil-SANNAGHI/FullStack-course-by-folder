// file: examples/1.2/clinic-map-parseint.mts
// Quantities arrive as text from a CSV import (comma-separated text) and must
// become numbers.
const quantities = ["1", "2", "3"];

// parseInt(text, radix) parses text as an integer written in base `radix`
console.log("broken:", quantities.map(parseInt));
// what map really called: parseInt(value, index), and the array as a third argument
console.log("calls:", parseInt("1", 0), parseInt("2", 1), parseInt("3", 2));
console.log("fixed:", quantities.map((text) => parseInt(text, 10)));
