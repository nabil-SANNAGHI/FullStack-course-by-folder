// file: examples/2.7/handler-error.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./error-boundary.tsx";

// Broken: the error is thrown in a click handler, outside rendering.
function CancelButton() {
  return (
    <button onClick={() => { throw new Error("cancel failed: 503"); }}>cancel</button>
  );
}

// Fixed: catch in the handler, store the error, throw it during the next render.
function FixedCancelButton() {
  const [error, setError] = useState<Error | null>(null);
  if (error !== null) throw error; // now inside rendering: the boundary sees it
  function cancel() {
    try {
      throw new Error("cancel failed: 503"); // stands for a failing request
    } catch (caught) {
      setError(caught instanceof Error ? caught : new Error(String(caught)));
    }
  }
  return <button onClick={cancel}>cancel</button>;
}

// React reports a handler's error to the window as an "error" event (reportError).
window.addEventListener("error", (event) => {
  console.log(`  window "error" event: ${String(event.error)}`);
  event.preventDefault(); // handled here; happy-dom would also print the stack
});

for (const Button of [CancelButton, FixedCancelButton]) {
  console.log(Button.name);
  const container = document.createElement("div");
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  boundary caught: ${String(error)}`),
  });
  await act(() => root.render(
    <ErrorBoundary fallback={() => <p>Something went wrong.</p>}>
      <Button />
    </ErrorBoundary>,
  ));
  try {
    await act(() => container.querySelector("button")?.click());
  } catch (error) {
    console.log(`  thrown out of the click: ${String(error)}`);
  }
  console.log(`  screen: ${container.innerHTML}`);
  await act(() => root.unmount());
}
await cleanup();
