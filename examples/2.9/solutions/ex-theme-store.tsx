// file: examples/2.9/solutions/ex-theme-store.tsx
import { cleanup } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";

type Theme = "light" | "dark";
type ThemeState = { theme: Theme; count: number; toggle: () => void };

const useTheme = create<ThemeState>()((set) => ({
  theme: "light",
  count: 0, // unrelated to the theme
  toggle: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
}));

const renders = { label: 0, counter: 0 }; // demo only
function ThemeLabel() {
  renders.label += 1;
  return <span>{useTheme((s) => s.theme)}</span>; // a primitive selector
}
function Counter() {
  renders.counter += 1;
  return <span>{useTheme((s) => s.count)}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <ThemeLabel />
      <Counter />
    </>,
  ),
); // no <StrictMode>
for (let i = 1; i <= 2; i += 1) {
  await act(() => useTheme.getState().toggle());
  console.log(`toggle ${i}: screen "${container.textContent}" ` +
    `renders ${JSON.stringify(renders)}`);
}
await act(() => root.unmount());
await cleanup();
