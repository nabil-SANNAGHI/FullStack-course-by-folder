// file: examples/1.1/arguments.mts
interface Cart {
  total: number;
}

function reassign(cart: Cart): void {
  cart = { total: 0 }; // changes only the parameter binding
}

function mutate(cart: Cart): void {
  cart.total = 0; // changes the object both bindings reach
}

const mine: Cart = { total: 500 };
reassign(mine);
console.log("after reassign:", mine.total);
mutate(mine);
console.log("after mutate:", mine.total);

const locked = { total: 500 };
locked.total = 700; // const stops reassignment, not mutation
console.log("const object:", locked.total);
