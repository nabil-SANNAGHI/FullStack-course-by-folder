// file: examples/1.2/debounce-demo.mts
import { debounce } from "./debounce.mts";

// Created once: every keystroke goes through the same wrapper and its timer.
const search = debounce((query) => console.log(`search ${query}`), 50);

// Simulated typing: setTimeout(callback, ms) runs callback about ms from now.
setTimeout(() => search("m"), 0);
setTimeout(() => search("mu"), 10);
setTimeout(() => search("mug"), 20); // 50 ms of quiet follow
setTimeout(() => search("tea"), 200); // a new burst of one keystroke
