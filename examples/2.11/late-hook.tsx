// file: examples/2.11/late-hook.tsx
// What-if (b): the hook is the FIRST import, instead of a --import flag.
import "./css-modules-hook.mts";
import { StatusBadge } from "./StatusBadge.tsx";

console.log(typeof StatusBadge);
