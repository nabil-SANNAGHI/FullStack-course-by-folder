// file: examples/2.11/broken/css-no-types.ts
// Without `/// <reference types="vite/client" />`, TypeScript knows no `.css` modules.
import styles from "../StatusBadge.module.css";

console.log(styles.badge);
