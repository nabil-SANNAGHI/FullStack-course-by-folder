// file: examples/1.3/solutions/ex-clone-cart.mts
// Starts from examples/1.3/exercises/ex-clone-cart.mts. The demo moved to
// ex-clone-cart-demo.mts, so the tests that import this file print nothing extra.
export interface CartLine {
  readonly sku: string;
  readonly quantity: number;
}

export class Cart {
  #lines: CartLine[] = [];

  // Builds a new Cart; add() makes a new object for every line.
  static fromLines(lines: readonly CartLine[]): Cart {
    const cart = new Cart();
    for (const line of lines) cart.add(line.sku, line.quantity);
    return cart;
  }

  add(sku: string, quantity: number): void {
    this.#lines.push({ sku, quantity });
  }

  get lines(): readonly CartLine[] {
    return [...this.#lines]; // a copy: callers cannot push into #lines
  }

  // A real Cart with its own lines, unlike structuredClone (Section 1.3.6).
  clone(): Cart {
    return Cart.fromLines(this.#lines);
  }
}
