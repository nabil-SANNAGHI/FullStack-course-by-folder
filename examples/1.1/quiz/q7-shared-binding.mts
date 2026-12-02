// file: examples/1.1/quiz/q7-shared-binding.mts
interface Tickets {
  readonly next: () => string;
  readonly reset: () => void;
}

function makeTickets(prefix: string): Tickets {
  let last = 0; // one binding per call of makeTickets
  return {
    next: () => {
      last += 1;
      return `${prefix}-${last}`;
    },
    reset: () => {
      last = 0;
    },
  };
}

const a = makeTickets("A");
const b = makeTickets("B");
a.next();
a.next();
b.next();
a.reset();
console.log(a.next(), b.next());
