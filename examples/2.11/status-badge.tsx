// file: examples/2.11/status-badge.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { StatusBadge, type Status } from "./StatusBadge.tsx";
import styles from "./StatusBadge.module.css";

console.log("map:", JSON.stringify(styles));
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const status of ["open", "shipped", "cancelled"] satisfies Status[]) {
  await act(() => root.render(<StatusBadge status={status} />));
  const badge = container.querySelector("span")!;
  console.log(`${status}: class="${badge.className}" text="${badge.textContent}"`);
}
await act(() => root.unmount());
await cleanup();
