// file: examples/1.1/fake-private.mts
let nextNumber = 1001; // module scope: declared outside the factory by mistake

function createOrderSequence(prefix: string): { readonly next: () => string } {
  return {
    next: () => {
      const number = `${prefix}-${nextNumber}`;
      nextNumber += 1;
      return number;
    },
  };
}

const acme = createOrderSequence("acme");
const globex = createOrderSequence("globex");
console.log(acme.next(), globex.next(), acme.next());
