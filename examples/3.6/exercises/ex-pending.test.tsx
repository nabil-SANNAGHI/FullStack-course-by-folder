// file: examples/3.6/exercises/ex-pending.test.tsx
// Run on your file:  npx tsx --test examples/3.6/exercises/ex-pending.test.tsx
// Run on the solution:  SOLUTION=1 npx tsx --test examples/3.6/exercises/ex-pending.test.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";

// react-dom checks for a DOM once, when it loads, so register before importing it.
GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act, createElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import type { NoteFormProps } from "./ex-pending.tsx";

const solution = process.env["SOLUTION"] === "1";
const target = solution ? "../solutions/ex-pending.tsx" : "./ex-pending.tsx";
const { NoteForm } = (await import(target)) as {
  NoteForm: (props: NoteFormProps) => ReactElement;
};

after(() => GlobalRegistrator.unregister());

test("the button disables and says Saving... while the action runs", async () => {
  let finish: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const received: string[] = [];
  const action = async (formData: FormData): Promise<void> => {
    received.push(String(formData.get("title")));
    await gate;
  };
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(createElement(NoteForm, { action })));
  const button = container.querySelector("button");
  assert.ok(button, "the form renders a button");
  assert.equal(button.textContent, "Save");
  assert.equal(button.disabled, false);

  await act(async () => {
    button.click();
  });
  assert.deepEqual(received, ["Gift wrap"], "the action received the form data");
  assert.equal(button.textContent, "Saving...", "label while pending");
  assert.equal(button.disabled, true, "disabled while pending");

  await act(async () => {
    finish();
    await gate;
  });
  assert.equal(button.textContent, "Save", "label after the action finished");
  assert.equal(button.disabled, false);
  await act(() => root.unmount());
});
