// file: examples/2.5/clinic-context-identity.tsx
import { createContext, use } from "react";
import { renderToString } from "react-dom/server";

// Two calls, two context objects: as if two modules each called createContext.
const LocaleContext = createContext("en-US"); // the one the provider renders
const LocaleContextCopy = createContext("en-US"); // a second copy

// Broken: reads the copy, which no provider above it provides.
function PriceBroken() {
  return <p>{`broken: ${use(LocaleContextCopy)}`}</p>;
}

// Fixed: reads the same object the provider renders.
function Price() {
  return <p>{`fixed: ${use(LocaleContext)}`}</p>;
}

console.log(`same object: ${Object.is(LocaleContext, LocaleContextCopy)}`);
console.log(renderToString(
  <LocaleContext value="ja-JP">
    <PriceBroken />
    <Price />
  </LocaleContext>,
));
