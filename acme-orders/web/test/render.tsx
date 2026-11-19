// file: acme-orders/web/test/render.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { after } from "node:test";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

// A browser-like DOM for this test file; node --test runs each file in its own process.
GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
after(() => GlobalRegistrator.unregister());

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
