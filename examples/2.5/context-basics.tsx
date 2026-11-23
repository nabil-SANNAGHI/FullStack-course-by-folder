// file: examples/2.5/context-basics.tsx
import { createContext, use } from "react";
import { renderToString } from "react-dom/server";

// One context object per context, created once at module level.
const LocaleContext = createContext("en-US"); // the default value

function Locale({ label }: { label: string }) {
  const locale = use(LocaleContext); // the nearest provider above, or the default
  return <p>{`${label}: ${locale}`}</p>;
}

console.log(renderToString(<Locale label="no provider" />));
console.log(
  renderToString(
    <LocaleContext value="ja-JP">
      <Locale label="inside" />
      <LocaleContext value="de-DE">
        <Locale label="nested" />
      </LocaleContext>
      <Locale label="inside again" />
    </LocaleContext>,
  ),
);

// The pre-19 provider form still works in React 19.3.1: it is the same object.
console.log("Provider === context:", LocaleContext.Provider === LocaleContext);
console.log(
  renderToString(
    <LocaleContext.Provider value="fr-FR">
      <Locale label="legacy provider" />
    </LocaleContext.Provider>,
  ),
);
