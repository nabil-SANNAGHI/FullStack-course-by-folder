// file: examples/1.8/what-ifs.mts
import snapshot, { increment as bumpSnapshot } from "./snapshot-counter.mts";
import live, { increment as bumpLive } from "./live-counter.mts";
import "./register.mts"; // side-effect import: runs the module, binds nothing
import "./register.mts"; // the same module again: its body does not run again

bumpSnapshot();
bumpLive();
console.log("default exports after increment:", snapshot, live);
