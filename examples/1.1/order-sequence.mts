// file: examples/1.1/order-sequence.mts
interface OrderSequence {
  readonly next: () => string;
  readonly peek: () => string;
}

function createOrderSequence(prefix: string, start: number): OrderSequence {
  let nextNumber = start; // private to this sequence: one binding per call
  return {
    next: () => {
      const number = `${prefix}-${nextNumber}`;
      nextNumber += 1;
      return number;
    },
    peek: () => `${prefix}-${nextNumber}`,
  };
}

const acme = createOrderSequence("acme", 1001);
const globex = createOrderSequence("globex", 1001);
console.log(acme.next(), globex.next(), acme.next());
console.log("next for acme:", acme.peek());
