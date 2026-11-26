// file: examples/2.11/quiz/q2-dismiss-focus.tsx
import { cleanup } from "../dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { describe, getByRole } from "../a11y.ts";

function Alerts({ manageFocus }: { manageFocus: boolean }) {
  const [alerts, setAlerts] = useState(["Late", "Unpaid", "Returned"]);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);

  function dismiss(index: number) {
    const next = alerts.filter((_, i) => i !== index);
    if (!manageFocus) return setAlerts(next);
    flushSync(() => setAlerts(next));
    // The row before the removed one, else the heading.
    const buttons = list.current?.querySelectorAll("button") ?? [];
    (buttons[index - 1] ?? heading.current)?.focus();
  }

  return (
    <section aria-labelledby="alerts-heading">
      <h2 id="alerts-heading" tabIndex={-1} ref={heading}>Alerts</h2>
      <ul ref={list}>
        {alerts.map((alert, index) => (
          <li key={alert}>
            <button type="button" onClick={() => dismiss(index)}>Dismiss {alert}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const focused = () =>
  document.activeElement === document.body ? "body" : describe(document.activeElement!);

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const manageFocus of [true, false]) {
  const ui = <Alerts key={String(manageFocus)} manageFocus={manageFocus} />;
  await act(() => root.render(ui));
  for (const name of ["Dismiss Returned", "Dismiss Late"]) {
    const button = getByRole(container, "button", { name }) as HTMLButtonElement;
    button.focus();
    await act(async () => button.click());
    console.log(`${manageFocus} after "${name}": ${focused()}`);
  }
}
await act(() => root.unmount());
await cleanup();
