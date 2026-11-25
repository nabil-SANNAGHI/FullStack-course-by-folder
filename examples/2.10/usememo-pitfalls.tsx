// file: examples/2.10/usememo-pitfalls.tsx
import { cleanup } from "./dom.ts";
import { act, memo, Profiler, useCallback, useMemo, useState } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const log = createRenderLog();
let calculations = 0; // demo only, as in usememo-basics.tsx

type Filters = { query: string };
function filterCustomers(filters: Filters): string[] {
  calculations++;
  return customers.filter((c) => c.toLowerCase().includes(filters.query));
}

// (a) The dependency is an object literal, new on every render.
function ObjectDependency() {
  const [clicks, setClicks] = useState(0);
  const filters = { query: "ma" };
  const visible = useMemo(() => filterCustomers(filters), [filters]);
  return <button onClick={() => setClicks(clicks + 1)}>{visible.length}</button>;
}

// (c) A stable function passed to a child that is, or is not, wrapped in memo.
type ButtonProps = { onSave: () => void };
function SaveButton({ onSave }: ButtonProps) {
  return (
    <Profiler id="child" onRender={log.onRender}>
      <i onClick={onSave}>save</i>
    </Profiler>
  );
}
const MemoSaveButton = memo(SaveButton);

function withChild(Child: ComponentType<ButtonProps>) {
  return function Parent() {
    const [clicks, setClicks] = useState(0);
    const onSave = useCallback(() => console.log("saved"), []);
    return (
      <>
        <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
        <Child onSave={onSave} />
      </>
    );
  };
}

const cases = [
  ["(a) useMemo, object dependency", ObjectDependency],
  ["(c) useCallback, plain child", withChild(SaveButton)],
  ["(c) useCallback, memo child", withChild(MemoSaveButton)],
] as const;
for (const [name, App] of cases) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<App />));
  const button = container.querySelector("button");
  if (button === null) throw new Error("not rendered");
  calculations = 0;
  log.clear();
  for (let i = 0; i < 3; i++) await act(() => button.click());
  const counts = `calculations ${calculations}, child ${log.entries.length}`;
  console.log(`${name.padEnd(31)} 3 clicks: ${counts}`);
  await act(() => root.unmount());
}
await cleanup();
