// file: examples/1.3/prototype-what-if.mts
interface Shipping {
  speed?: string; // ? marks an optional property (Section 1.3.2)
}

const defaults = { speed: "standard" };
const rush: Shipping = Object.create(defaults); // any (Chapter 1.10)
rush.speed = "express"; // own property shadows the inherited one
console.log(rush.speed);
delete rush.speed; // delete removes an own property; TypeScript allows it on ? keys
console.log(rush.speed); // the inherited value shows through again

const other: Shipping = Object.create(defaults);
defaults.speed = "slow"; // change the prototype after both objects exist
console.log(rush.speed, other.speed);
