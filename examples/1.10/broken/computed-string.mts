// file: examples/1.10/broken/computed-string.mts
const fraction = String(5).padStart(2, "0"); // a computed string: type string
console.log(new Intl.NumberFormat("en-US").format(`1.${fraction}`));
