"use client";

import type { ReactNode } from "react";

export function Panel({ children }: { children: ReactNode }) {
  return <section data-panel="client">{children}</section>;
}
