// file: examples/1.2/broken/arrow-method.mts
const cart = {
  name: "acme-web",
  label: () => `cart ${this.name}`, // bug: an arrow as a method
};

try {
  console.log(cart.label());
} catch (error) {
  console.log(String(error));
}
