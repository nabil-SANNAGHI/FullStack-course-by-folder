// file: examples/2.10/usememo-stale-deps.tsx
import { cleanup, type } from "./dom.ts";
import { act, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

const orders = [
  { id: "A-0001", customer: "Mara Lind" },
  { id: "A-0002", customer: "Omar Haddad" },
  { id: "A-0003", customer: "Mei Chen" },
];
type Props = { all: typeof orders };

function matches(all: typeof orders, text: string) {
  return all.filter((o) => o.customer.toLowerCase().includes(text.toLowerCase()));
}

function Buggy({ all }: Props) {
  const [text, setText] = useState("");
  // BUG: the calculation reads `text`, but only `all` is listed.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the mistake on purpose
  const visible = useMemo(() => matches(all, text), [all]);
  return <List text={text} setText={setText} ids={visible.map((o) => o.id)} />;
}

function Fixed({ all }: Props) {
  const [text, setText] = useState("");
  const visible = useMemo(() => matches(all, text), [all, text]);
  return <List text={text} setText={setText} ids={visible.map((o) => o.id)} />;
}

type ListProps = { text: string; setText: (t: string) => void; ids: string[] };
function List({ text, setText, ids }: ListProps) {
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <p>{ids.join(" ")}</p>
    </>
  );
}

for (const [name, Search] of [["buggy", Buggy], ["fixed", Fixed]] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Search all={orders} />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("not rendered");
  await act(() => type(input, "omar"));
  const shown = container.querySelector("p")?.textContent;
  console.log(`${name}: input "${input.value}", rows ${shown}`);
  await act(() => root.unmount());
}
await cleanup();
