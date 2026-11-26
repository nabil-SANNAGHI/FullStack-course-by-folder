// file: examples/2.11/clinic-idrefs.tsx
// After a refactor the heading's id changed; the section still points at the old one.
import { cleanup } from "./dom.ts";
import { act, useId } from "react";
import { createRoot } from "react-dom/client";
import { accessibilityTree, checkIdRefs } from "./a11y.ts";

function BrokenSummary() {
  return (
    <section aria-labelledby="summary-title" aria-describedby="summary-note">
      <h2 id="order-summary-title">Order summary</h2>
      <p id="summary-notes">Prices include VAT.</p>
    </section>
  );
}

// Fixed: one useId call; both ends of each reference come from the same variable.
function FixedSummary() {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} aria-describedby={`${id}-note`}>
      <h2 id={`${id}-title`}>Order summary</h2>
      <p id={`${id}-note`}>Prices include VAT.</p>
    </section>
  );
}

const variants = [["broken", BrokenSummary], ["fixed", FixedSummary]] as const;
for (const [label, Summary] of variants) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Summary />));
  console.log(`${label}:\n${accessibilityTree(container)}`);
  const problems = checkIdRefs(container);
  console.log(problems.length === 0 ? "  id refs: ok" : `  ${problems.join("\n  ")}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
