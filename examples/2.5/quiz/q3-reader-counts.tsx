// file: examples/2.5/quiz/q3-reader-counts.tsx
import { cleanup } from "../dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

const ThemeContext = createContext("light");
const renders = { reader: 0, plain: 0, inline: 0 }; // demo only

function Reader() {
  renders.reader += 1;
  return <p>{use(ThemeContext)}</p>;
}

function Plain() {
  renders.plain += 1; // reads no context
  return <p>plain</p>;
}

function Inline() {
  renders.inline += 1; // reads no context
  return <p>inline</p>;
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState("light");
  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        toggle
      </button>
      <Inline />
      {children}
    </ThemeContext>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <ThemeProvider>
      <Reader />
      <Plain />
    </ThemeProvider>,
  ),
); // no <StrictMode>
await act(() => container.querySelector("button")?.click());
await act(() => container.querySelector("button")?.click());
console.log(Object.entries(renders).map(([name, n]) => `${name} ${n}`).join(", "));
await act(() => root.unmount());
await cleanup();
