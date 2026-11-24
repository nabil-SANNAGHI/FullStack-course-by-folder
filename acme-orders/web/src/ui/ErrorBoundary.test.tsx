// file: acme-orders/web/src/ui/ErrorBoundary.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { click, render } from "../../test/render.tsx";
import { ErrorBoundary } from "./ErrorBoundary.tsx";

const flaky = { fails: true }; // the test decides when the child stops throwing

function Flaky() {
  if (flaky.fails) throw new Error("price service down");
  return <p>Loaded</p>;
}

test("shows the fallback, keeps siblings, and reset renders the children", async (t) => {
  // React reports each caught error with console.error. Expected here, so silenced.
  t.mock.method(console, "error", () => {});
  const log: string[] = [];
  const { container, unmount } = await render(
    <>
      <ErrorBoundary
        onError={(error) => log.push(`caught: ${error.message}`)}
        onReset={() => log.push("reset")}
        fallback={(_error, reset) => (
          <button type="button" onClick={reset}>Try again</button>
        )}
      >
        <Flaky />
      </ErrorBoundary>
      <p>Sibling</p>
    </>,
  );
  const fallback = '<button type="button">Try again</button>';
  assert.equal(container.innerHTML, `${fallback}<p>Sibling</p>`);
  flaky.fails = false;
  const button = container.querySelector("button");
  if (button === null) throw new Error("no Try again button");
  await click(button);
  assert.equal(container.innerHTML, "<p>Loaded</p><p>Sibling</p>");
  assert.deepEqual(log, ["caught: price service down", "reset"]);
  await unmount();
});

test("without onError, the error goes to console.error", async (t) => {
  const consoleError = t.mock.method(console, "error", () => {});
  flaky.fails = true;
  const { unmount } = await render(
    <ErrorBoundary fallback={() => <p>Something went wrong.</p>}>
      <Flaky />
    </ErrorBoundary>,
  );
  const logged = consoleError.mock.calls.map((call) => call.arguments[0]);
  const ours = logged.filter((first) => first instanceof Error);
  assert.deepEqual(ours.map((error) => error.message), ["price service down"]);
  await unmount();
});
