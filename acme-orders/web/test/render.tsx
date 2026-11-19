// file: acme-orders/web/test/render.tsx
import "./dom.ts"; // first: registers the DOM before react-dom is loaded
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

export type Rendered = {
  container: HTMLElement;
  rerender: (ui: ReactNode) => Promise<void>;
  unmount: () => Promise<void>;
};

// Renders like main.tsx does (inside StrictMode) and waits for the commit.
export async function render(ui: ReactNode): Promise<Rendered> {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(() => root.render(<StrictMode>{ui}</StrictMode>));
  return {
    container,
    // Renders new elements into the same root, as root.render does in Section 2.1.5.
    rerender: async (next) => {
      await act(() => root.render(<StrictMode>{next}</StrictMode>));
    },
    unmount: async () => {
      await act(() => root.unmount());
      container.remove();
    },
  };
}

// Clicks inside act, so the state update is rendered and committed before it returns.
export async function click(element: HTMLElement): Promise<void> {
  await act(() => element.click());
}

// Types like a browser: React ignores a plain `input.value = text` (it compares with
// the last value it saw), so set the value natively and fire a bubbling input event.
export async function type(input: HTMLInputElement, text: string): Promise<void> {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  await act(() => {
    descriptor?.set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
