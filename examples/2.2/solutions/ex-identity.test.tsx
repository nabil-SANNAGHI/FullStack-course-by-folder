// file: examples/2.2/solutions/ex-identity.test.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { act, useState } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";

before(() => {
  GlobalRegistrator.register();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});
after(async () => {
  await GlobalRegistrator.unregister();
});

// Renders a, runs `between` (the user acts), renders b, then calls `check`.
async function renderTwice(
  a: ReactElement,
  b: ReactElement,
  between: (container: HTMLElement) => void,
  check: (container: HTMLElement) => void,
): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(a));
  between(container);
  await act(() => root.render(b));
  check(container);
  await act(() => root.unmount());
}

function Seed({ initial }: { initial: string }) {
  const [value] = useState(initial); // read only at mount (Chapter 2.3)
  return <p>{value}</p>;
}

function NoteList({ ids, keyBy }: { ids: readonly string[]; keyBy: "id" | "index" }) {
  return (
    <ul>
      {ids.map((id, i) => (
        <li key={keyBy === "id" ? id : i}>
          {id} <input aria-label={`Note for ${id}`} />
        </li>
      ))}
    </ul>
  );
}

function liFor(container: HTMLElement, id: string): HTMLLIElement {
  const li = [...container.querySelectorAll("li")].find((node) =>
    node.textContent?.startsWith(id),
  );
  if (li === undefined) throw new Error(`no <li> for ${id}`);
  return li;
}

test("a keyed reorder keeps each <li> node", async () => {
  let nodeA: HTMLLIElement | undefined;
  await renderTwice(
    <NoteList ids={["a", "b"]} keyBy="id" />,
    <NoteList ids={["b", "a"]} keyBy="id" />,
    (c) => (nodeA = liFor(c, "a")),
    (c) => assert.equal(liFor(c, "a"), nodeA),
  );
});

test("a new key remounts and reads the new initial value", async () => {
  const text = (c: HTMLElement) => c.textContent;
  await renderTwice(<Seed key="1" initial="old" />, <Seed key="2" initial="new" />,
    () => {}, (c) => assert.equal(text(c), "new"));
  await renderTwice(<Seed initial="old" />, <Seed initial="new" />,
    () => {}, (c) => assert.equal(text(c), "old")); // no key: same identity
});

test("a wrapper type change replaces the subtree and empties the input", async () => {
  await renderTwice(
    <div><input aria-label="Note" /></div>,
    <section><input aria-label="Note" /></section>,
    (c) => {
      const input = c.querySelector("input");
      if (input !== null) input.value = "typed";
    },
    (c) => assert.equal(c.querySelector("input")?.value, ""),
  );
});

test("index keys leave typed text on the wrong row after an insert", async () => {
  await renderTwice(
    <NoteList ids={["a", "b"]} keyBy="index" />,
    <NoteList ids={["new", "a", "b"]} keyBy="index" />,
    (c) => {
      const input = liFor(c, "a").querySelector("input");
      if (input !== null) input.value = "note-a";
    },
    (c) => assert.equal(liFor(c, "new").querySelector("input")?.value, "note-a"),
  );
});
