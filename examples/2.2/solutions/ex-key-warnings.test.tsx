// file: examples/2.2/solutions/ex-key-warnings.test.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { act } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";

before(() => {
  GlobalRegistrator.register();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});
after(async () => {
  await GlobalRegistrator.unregister();
});

// Renders `element` and returns every console.error message that mentions keys.
async function keyWarnings(element: ReactElement): Promise<string[]> {
  const messages: string[] = [];
  const original = console.error;
  // React passes a format string with %s placeholders plus arguments: join them all.
  console.error = (...args: unknown[]) => messages.push(args.map(String).join(" "));
  try {
    const root = createRoot(document.createElement("div"));
    await act(() => root.render(element));
    await act(() => root.unmount());
  } finally {
    console.error = original; // restore even when rendering throws
  }
  return messages.filter((message) => message.includes("key"));
}

const names = ["Mug", "Tea"];

function Unkeyed() {
  return <ul>{names.map((name) => <li>{name}</li>)}</ul>;
}
function Keyed() {
  return <ul>{names.map((name) => <li key={name}>{name}</li>)}</ul>;
}
function Duplicated() {
  return <ul>{names.map((name) => <li key="same">{name}</li>)}</ul>;
}

test("an unkeyed list warns and names its parent", async () => {
  const warnings = await keyWarnings(<Unkeyed />);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0] ?? "", /Check the render method of `Unkeyed`/);
});

test("a keyed list does not warn", async () => {
  assert.deepEqual(await keyWarnings(<Keyed />), []);
});

test("duplicate keys warn", async () => {
  const warnings = await keyWarnings(<Duplicated />);
  const duplicate = "Encountered two children with the same key";
  assert.ok(warnings.some((warning) => warning.includes(duplicate)));
});
