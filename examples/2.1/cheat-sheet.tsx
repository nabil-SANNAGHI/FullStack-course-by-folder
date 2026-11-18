// file: examples/2.1/cheat-sheet.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { isDeepStrictEqual } from "node:util";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { jsx } from "react/jsx-runtime";

// JSX ("jsx": "react-jsx") compiles to jsx(type, props); children go into props.
const tag = <h1 className="title">Acme</h1>;
const call = jsx("h1", { className: "title", children: "Acme" });
console.log("JSX equals jsx():", isDeepStrictEqual(tag, call));

// Props: one typed, read-only object; destructure it, give defaults, never assign.
type CardProps = Readonly<{
  title: string; // strings render as escaped text
  stock: number;
  tone?: "plain" | "warning";
  children: ReactNode; // anything React can render
}>;

// Component: capitalized name; pure: same props, same elements, no side effects.
function Card({ title, stock, tone = "plain", children }: CardProps) {
  const notes: string[] = []; // created by this render: local mutation is fine
  if (stock < 3) notes.push("low");
  return (
    <section className={tone}>
      <h2>{title}</h2>
      {/* && needs a boolean left side (stock > 0), or a 0 is rendered */}
      {stock > 0 && <p>{stock} left</p>}
      {stock === 0 && <p>sold out</p>}
      {notes.map((note) => <em key={note}>{note}</em>)}
      {children}
    </section>
  );
}

// Root: root.render triggers a render (components run), then a commit (DOM changes).
GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement("div");
const root = createRoot(container);

// StrictMode: development only; calls each component twice to expose impurity.
const ui = (stock: number) => (
  <StrictMode>
    <Card title="<b>Mug" stock={stock}>Tea</Card>
  </StrictMode>
);

await act(() => root.render(ui(2)));
const first = container.querySelector("section");
console.log(container.innerHTML);
await act(() => root.render(ui(0))); // re-render with new props
console.log(container.innerHTML);
console.log("same <section> node:", container.querySelector("section") === first);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
