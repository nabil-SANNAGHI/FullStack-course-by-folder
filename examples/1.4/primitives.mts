// file: examples/1.4/primitives.mts
// one value of each primitive type; 10n is a bigint (the n suffix, Section 1.4.4)
const values: unknown[] = [42, 10n, "mug", true, Symbol("orderId"), undefined, null];
console.log(values.map((value) => typeof value).join(" "));
console.log(typeof [], typeof (() => 1), Array.isArray([]));
console.log(typeof new String("abc")); // a wrapper object: never create one yourself
console.log(JSON.stringify({ a: undefined, b: null })); // JSON has no undefined
