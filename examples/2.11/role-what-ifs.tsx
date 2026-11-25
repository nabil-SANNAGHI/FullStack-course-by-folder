// file: examples/2.11/role-what-ifs.tsx
import { cleanup } from "./dom.ts";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { accessibilityTree, isExposed } from "./a11y.ts";

const variants: Record<string, ReactNode> = {
  "aria-hidden": (
    <div aria-hidden="true">
      <button type="button">Add Widget to cart</button>
    </div>
  ),
  hidden: (
    <div hidden>
      <button type="button">Add Widget to cart</button>
    </div>
  ),
  "display: none": (
    <div style={{ display: "none" }}>
      <button type="button">Add Widget to cart</button>
    </div>
  ),
  "layout table": (
    <table role="presentation">
      <tbody>
        <tr>
          <td>Widget</td>
        </tr>
      </tbody>
    </table>
  ),
  "unnamed section, nested header": (
    <article>
      <header>Widget</header>
      <section>Details</section>
    </article>
  ),
};

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const [label, ui] of Object.entries(variants)) {
  await act(() => root.render(<>{ui}</>));
  const button = container.querySelector("button");
  const exposed = button === null ? "" : ` (button exposed: ${isExposed(button)})`;
  console.log(`${label}${exposed}:\n${accessibilityTree(container) || "(empty)"}`);
}
await act(() => root.unmount());
await cleanup();
