// file: examples/2.7/solutions/ex-lazy-retry.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, lazy, Suspense, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "../error-boundary.tsx";

function SalesReport() {
  return <p>sales report</p>;
}

let attempts = 0;
// Stands in for `import("./SalesReport.tsx")`; the first download fails.
function loadReport(): Promise<{ default: ComponentType }> {
  attempts += 1;
  const fail = attempts === 1;
  return sleep(50).then(() => {
    if (fail) throw new Error("chunk failed");
    return { default: SalesReport };
  });
}

function ReportPanel() {
  // A rejected lazy stays cached, so a retry needs a new lazy component. It lives in
  // state (created once, not on every render) and is replaced only by Try again.
  const [Report, setReport] = useState(() => lazy(loadReport));
  return (
    <ErrorBoundary
      // Updater form: the lazy component is itself a function.
      onReset={() => setReport(() => lazy(loadReport))}
      fallback={(error, tryAgain) => (
        <p>{error.message} <button onClick={tryAgain}>Try again</button></p>
      )}
    >
      <Suspense fallback={<p>loading code</p>}>
        <Report />
      </Suspense>
    </ErrorBoundary>
  );
}

const container = document.createElement("div");
// The error is expected: replace React's long console report with one line.
const root = createRoot(container, {
  onCaughtError: (error) => console.log(`(caught: ${String(error)})`),
});
const snap = (label: string) =>
  console.log(`${label}: ${container.textContent} (attempts: ${attempts})`);
await act(() => root.render(<ReportPanel />)); // no <StrictMode>
snap("first");
await act(() => sleep(100));
snap("100 ms");
await act(() => container.querySelector("button")?.click());
snap("clicked");
await act(() => sleep(100));
snap("100 ms later");
await act(() => root.unmount());
await cleanup();
