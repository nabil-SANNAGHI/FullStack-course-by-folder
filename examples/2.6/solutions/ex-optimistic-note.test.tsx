// file: examples/2.6/solutions/ex-optimistic-note.test.tsx
import { cleanup, sleep } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createNotesApi, Notes } from "./ex-optimistic-note.tsx";

after(cleanup);

const items = (container: HTMLElement) =>
  [...container.querySelectorAll("li")].map((li) => li.textContent);

async function renderNotes(fail: boolean) {
  const api = createNotesApi(20);
  if (fail) api.failNext(1);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Notes api={api} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(40));
  assert.deepEqual(items(container), ["first"]);
  await act(() => container.querySelector("button")!.click());
  await act(() => sleep(2)); // onMutate awaits cancelQueries before it writes
  assert.deepEqual(items(container), ["first", "second"], "shown at once");
  await act(() => sleep(80)); // the write and the refetch settle
  const result = { items: items(container), alert: container.querySelector("p") };
  await act(() => root.unmount());
  queryClient.clear();
  return result;
}

test("a successful write keeps the optimistic note", async () => {
  const { items, alert } = await renderNotes(false);
  assert.deepEqual(items, ["first", "second"]);
  assert.equal(alert, null);
});

test("a failed write restores the list and reports the error", async () => {
  const { items, alert } = await renderNotes(true);
  assert.deepEqual(items, ["first"]);
  assert.equal(alert?.textContent, "Note not saved");
});
