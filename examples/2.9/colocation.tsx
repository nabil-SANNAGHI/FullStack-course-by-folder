// file: examples/2.9/colocation.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

const renders = { page: 0, history: 0, a: 0, b: 0 }; // demo only

function History() {
  renders.history += 1; // stands in for the expensive order history
  return <p>order history</p>;
}

// Lifted: the page owns both counts, so every click re-renders the whole page.
function Counter(props: { label: "a" | "b"; count: number; onAdd: () => void }) {
  renders[props.label] += 1;
  return <button onClick={props.onAdd}>{props.label}: {props.count}</button>;
}
function LiftedPage() {
  renders.page += 1;
  const [counts, setCounts] = useState({ a: 0, b: 0 });
  const add = (label: "a" | "b") => setCounts({ ...counts, [label]: counts[label] + 1 });
  return (
    <>
      <History />
      <Counter label="a" count={counts.a} onAdd={() => add("a")} />
      <Counter label="b" count={counts.b} onAdd={() => add("b")} />
    </>
  );
}

// Colocated: each counter owns its count; the page has no state.
function OwnCounter(props: { label: "a" | "b" }) {
  renders[props.label] += 1;
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{props.label}: {count}</button>;
}
function ColocatedPage() {
  renders.page += 1;
  return (
    <>
      <History />
      <OwnCounter label="a" />
      <OwnCounter label="b" />
    </>
  );
}

// Mistake: page-level state shared through a context only counter "a" reads.
const CountContext = createContext({ count: 0, add: () => {} });
function ContextCounter() {
  renders.a += 1;
  const { count, add } = use(CountContext);
  return <button onClick={add}>a: {count}</button>;
}
function ContextPage() {
  renders.page += 1;
  const [count, setCount] = useState(0);
  return (
    <CountContext value={{ count, add: () => setCount(count + 1) }}>
      <History />
      <ContextCounter />
      <OwnCounter label="b" />
    </CountContext>
  );
}

async function run(title: string, page: ReactNode) {
  Object.assign(renders, { page: 0, history: 0, a: 0, b: 0 });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(page));
  const button = container.querySelector("button"); // counter "a"
  if (button === null) throw new Error("not rendered");
  for (let i = 0; i < 3; i += 1) await act(() => button.click());
  const counts = JSON.stringify(renders);
  console.log(`${title.padEnd(9)} ${button.textContent}, renders ${counts}`);
  await act(() => root.unmount());
  container.remove();
}

await run("lifted", <LiftedPage />);
await run("colocated", <ColocatedPage />);
await run("context", <ContextPage />);
await cleanup();
