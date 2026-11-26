// file: examples/2.11/badge-typo.tsx
// What-if (c): a misspelled key. It type-checks: every key is allowed by the index type.
import { cleanup } from "./dom.ts";
import assert from "node:assert/strict";
import { act } from "react";
import { createRoot } from "react-dom/client";
import styles from "./StatusBadge.module.css";

type Status = "open" | "shipped" | "cancelled";
const variants: Record<Status, string | undefined> = {
  open: styles.open,
  shipped: styles.shipped,
  cancelled: styles.canceled, // typo: the file says .cancelled
};

function Badge({ status }: { status: Status }) {
  return <span className={`${styles.badge} ${variants[status]}`}>{status}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Badge status="cancelled" />));
console.log(`class="${container.querySelector("span")!.className}"`);
await act(() => root.unmount());
await cleanup();

// The fix is a check a test can run: every variant must name a class in the file.
const missing = Object.entries(variants).filter(([, name]) => name === undefined);
assert.deepEqual(missing.map(([status]) => status), [], "variants without a class");
