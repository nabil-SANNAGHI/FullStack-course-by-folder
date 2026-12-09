// file: examples/1.10/computed-string.mts
const fraction = String(5).padStart(2, "0"); // a computed string: type string
const amount = `1.${fraction}` as `${number}`; // asserted, not checked
console.log(new Intl.NumberFormat("en-US").format(amount));
