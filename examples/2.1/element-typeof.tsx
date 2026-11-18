// file: examples/2.1/element-typeof.tsx
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const real = createElement("a", { href: "/help" }, "Help");
console.log("$$typeof:", (real as unknown as { $$typeof: symbol }).$$typeof);
const roundTrip: object = JSON.parse(JSON.stringify(real));
console.log("survives JSON:", "$$typeof" in roundTrip);

// Attacker-controlled JSON shaped like an element. JSON has no symbols.
const fromServer: unknown = JSON.parse(
  '{"type":"a","props":{"href":"javascript:alert(1)","children":"Win"}}',
);
console.log("valid element:", isValidElement(fromServer));

try {
  renderToStaticMarkup(createElement("div", null, fromServer as ReactNode));
} catch (error) {
  console.log("caught:", (error as Error).message.split(" (found")[0]);
}
