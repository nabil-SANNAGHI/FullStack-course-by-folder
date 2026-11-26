// file: examples/2.11/solutions/ex-disclosure.tsx
import "../dom.ts";
import { useId, useState } from "react";

// APG disclosure pattern: a real button whose aria-expanded tells assistive technology
// whether the content it controls is shown.
export function TaxBreakdown() {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  return (
    <section>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen(!open)}
      >
        Show tax breakdown
      </button>
      {/* Always rendered, so aria-controls always points at an element. */}
      <div id={regionId} hidden={!open}>
        <p>VAT 20%: 4.00 USD</p>
      </div>
    </section>
  );
}
