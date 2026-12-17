// file: examples/3.10/variants/less-js/static/Panel.tsx
"use client";

import { useState } from "react";
import HeavyList from "./HeavyList";

export function Panel() {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(true)}>Show words</button>
      {open ? <HeavyList /> : null}
    </section>
  );
}
