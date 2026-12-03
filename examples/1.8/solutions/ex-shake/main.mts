// file: examples/1.8/solutions/ex-shake/main.mts
// Named imports tell the bundler exactly which helpers the app uses.
import { formatCents, init } from "./utils/index.mts";

init();
console.log(formatCents(1250, "EUR"));
