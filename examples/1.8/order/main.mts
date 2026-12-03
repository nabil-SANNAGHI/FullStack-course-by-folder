// file: examples/1.8/order/main.mts
console.log("main: body"); // written first, printed last: imports run before the body

import "./a.mts"; // side-effect imports (Section 1.8.2): run a, then b
import "./b.mts";
