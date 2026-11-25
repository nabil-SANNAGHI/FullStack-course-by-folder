// file: examples/2.11/names-broken-error.tsx
import { cleanup } from "./dom.ts";
import { act, useId } from "react";
import { createRoot } from "react-dom/client";
import { describeField, getByRole } from "./a11y.ts";

const message = "Use the form name@example.com.";

// Broken: the only sign of the error is a red border from the `invalid` class.
function ColourOnly({ error }: { error: boolean }) {
  return (
    <label>
      E-mail <input type="email" className={error ? "invalid" : undefined} />
    </label>
  );
}

// Fixed: text on screen, aria-invalid, and the text linked by aria-describedby.
function Linked({ error }: { error: boolean }) {
  const errorId = `${useId()}-error`;
  return (
    <p>
      <label>
        E-mail
        <input
          type="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </label>
      {error && <span id={errorId}>{message}</span>}
    </p>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const [label, Field] of [["colour only", ColourOnly], ["linked", Linked]] as const) {
  for (const error of [false, true]) {
    await act(() => root.render(<Field error={error} />));
    const field = getByRole(container, "textbox", { name: "E-mail" });
    console.log(`${label}, error=${error}: ${describeField(field)}`);
  }
}
await act(() => root.unmount());
await cleanup();
