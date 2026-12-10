"use client";

import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return <section data-card="client">{children}</section>;
}
