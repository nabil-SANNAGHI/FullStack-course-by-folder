// file: examples/1.2/debounce-per-call.mts
import { debounce } from "./debounce.mts";

let wrappersCreated = 0; // diagnosis: count the debounced functions

// Bug: the debounced function is created inside the handler.
function onInput(query: string): void {
  wrappersCreated += 1;
  const search = debounce((q) => console.log(`search ${q}`), 50); // new closure
  search(query);
}

setTimeout(() => onInput("m"), 0);
setTimeout(() => onInput("mu"), 10);
setTimeout(() => onInput("mug"), 20);
setTimeout(() => console.log("wrappers created:", wrappersCreated), 200);
