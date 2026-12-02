// Starter for the exercise "Challenge: clone a cart" (Section 1.3.10). Copy this file
// to examples/1.3/solutions/ex-clone-cart.mts and extend it there.
interface CartLine {
  readonly sku: string;
  readonly quantity: number;
}

class Cart {
  #lines: CartLine[] = [];

  add(sku: string, quantity: number): void {
    this.#lines.push({ sku, quantity });
  }

  get lines(): readonly CartLine[] {
    return [...this.#lines]; // a copy: callers cannot push into #lines
  }
}

const cart = new Cart();
cart.add("MUG", 2);
const copy = structuredClone(cart); // tsc types the copy as Cart (Section 1.3.9)
console.log("instanceof Cart:", copy instanceof Cart);
try {
  copy.add("CUP", 1);
} catch (error) {
  console.log(String(error));
}
