// file: examples/2.11/dom.ts
// Test-environment setup for Chapter 2.11. Import it first, before any React import:
// react-dom checks for a DOM once, when it is loaded.
import { GlobalRegistrator } from "@happy-dom/global-registrator";

// A real https URL: on happy-dom's default about:blank page, pushState leaves location.
GlobalRegistrator.register({ url: "https://acme.test/" });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// Simulates typing: React remembers the last value it saw, so a plain
// `input.value = text` is not reported as a change. Setting the value through the
// native setter and firing a bubbling "input" event is what a browser does.
export function type(input: HTMLInputElement, text: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  descriptor?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

// A promise that resolves after `ms` milliseconds (fake network delays in examples).
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function cleanup(): Promise<void> {
  await GlobalRegistrator.unregister();
}
