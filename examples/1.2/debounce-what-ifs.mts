// file: examples/1.2/debounce-what-ifs.mts
import { mock } from "node:test";
import { debounce } from "./debounce.mts";

mock.timers.enable({ apis: ["setTimeout"] }); // a fake clock outside a test

const search = debounce((query) => console.log(`search ${query}`), 50);
search("m");
mock.timers.tick(10);
search("mu");
mock.timers.tick(10);
search("mug");
mock.timers.tick(49); // 1 ms short of the wait
console.log("after 49 ms: nothing yet");
mock.timers.tick(1);

// What if the wait is shorter than the gap between keystrokes?
const hasty = debounce((query) => console.log(`hasty ${query}`), 5);
hasty("m");
mock.timers.tick(10);
hasty("mu");
mock.timers.tick(10);
hasty("mug");
mock.timers.tick(10);

mock.timers.reset();
