// file: examples/1.3/solutions/ex-clone-cart-demo.mts
import { Cart } from "./ex-clone-cart.mts";

const cart = new Cart();
cart.add("MUG", 2);
const copy = cart.clone(); // replaces structuredClone(cart)
console.log("instanceof Cart:", copy instanceof Cart);
copy.add("CUP", 1);
console.log("original:", cart.lines);
console.log("clone:", copy.lines);
