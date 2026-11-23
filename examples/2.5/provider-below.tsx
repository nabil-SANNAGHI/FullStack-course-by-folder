// file: examples/2.5/provider-below.tsx
import { createContext, use, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

const LocaleContext = createContext("en-US");

// Broken 1: the component renders the provider itself, then reads above it.
function SelfProvided() {
  const locale = use(LocaleContext);
  return <LocaleContext value="ja-JP"><p>{`self: ${locale}`}</p></LocaleContext>;
}

function Reader() {
  return <p>{`sibling: ${use(LocaleContext)}`}</p>;
}

// Broken 2: the provider wraps a sibling, not the reader.
function Settings({ children }: { children: ReactNode }) {
  return <LocaleContext value="ja-JP">{children}</LocaleContext>;
}

console.log(renderToString(<SelfProvided />));
console.log(renderToString(<main><Settings><hr /></Settings><Reader /></main>));

// Fixed: the provider sits above the reader in the tree.
console.log(renderToString(<Settings><Reader /></Settings>));
