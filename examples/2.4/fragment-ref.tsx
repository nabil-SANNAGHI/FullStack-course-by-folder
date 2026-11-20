// file: examples/2.4/fragment-ref.tsx
import { cleanup } from "./dom.ts";
import { act, Fragment, type FragmentInstance } from "react";
import { createRoot } from "react-dom/client";

function logClick(event: Event): void {
  const target = event.currentTarget as HTMLElement;
  console.log(`  click listener on <${target.tagName.toLowerCase()}>`);
}

// Cart fields with no wrapper element: the parent's layout stays untouched.
function DeliveryFields() {
  function attach(fragment: FragmentInstance | null) {
    if (fragment === null) return;
    fragment.focus(); // the first focusable node inside (happy-dom: any element)
    fragment.addEventListener("click", logClick); // on every first-level child
    return () => fragment.removeEventListener("click", logClick);
  }
  return (
    <Fragment ref={attach}>
      <input name="postcode" aria-label="Postcode" />
      <input name="note" aria-label="Delivery note" />
      <p>Free delivery over 50 EUR</p>
    </Fragment>
  );
}

const form = document.body.appendChild(document.createElement("form"));
const root = createRoot(form);
await act(() => root.render(<DeliveryFields />)); // no <StrictMode>
const children = [...form.children].map((node) => node.tagName.toLowerCase());
console.log(`form children: ${children.join(", ")}`);
const focused = document.activeElement?.getAttribute("name") ?? "none";
console.log(`focused: ${document.activeElement?.tagName} ${focused}`);
console.log("click the note input:");
await act(() => form.querySelector<HTMLInputElement>("[name=note]")?.click());
console.log("click the paragraph:");
await act(() => form.querySelector("p")?.click());
await act(() => root.unmount());
await cleanup();
