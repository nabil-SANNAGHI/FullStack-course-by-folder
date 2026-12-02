// file: examples/1.2/quiz/q1-this-calls.mts
const cart = {
  owner: "Ada",
  label(prefix: string) {
    return `${prefix} ${this.owner}`;
  },
};

console.log(cart.label("cart of"));
const label = cart.label;
try {
  console.log(label("cart of"));
} catch (error) {
  console.log(String(error));
}
console.log(label.call({ owner: "Linus" }, "cart of"));
