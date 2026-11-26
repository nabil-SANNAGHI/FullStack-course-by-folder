// file: examples/2.11/css-modules/main.ts
import styles from "./Badge.module.css";
import legacy from "./Legacy.module.css";

// The default export maps each local class name to its scoped name.
document.body.textContent = JSON.stringify({ styles, legacy });
