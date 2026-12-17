// file: examples/3.10/variants/less-js/dynamic/Panel.tsx
"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const HeavyList = dynamic(() => import("./HeavyList"), {
  loading: () => <p id="heavy">Loading...</p>,
});

export function Panel() {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(true)}>Show words</button>
      {open ? <HeavyList /> : null}
    </section>
  );
}
