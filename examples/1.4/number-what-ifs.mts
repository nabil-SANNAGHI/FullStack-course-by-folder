// file: examples/1.4/number-what-ifs.mts
// toFixed rounds the stored value, not the decimal text you typed
console.log((1.005).toFixed(2), (2.345).toFixed(2), (1.005).toFixed(20));
console.log(19.99 * 100, 1.15 * 100, 4.35 * 100); // dollars to cents, the naive way
