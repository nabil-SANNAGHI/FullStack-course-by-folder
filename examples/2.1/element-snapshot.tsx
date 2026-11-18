// file: examples/2.1/element-snapshot.tsx
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

let cents = 1999;
const label = createElement("p", null, "Total: ", cents, " cents"); // a snapshot

cents = 2498;
console.log("old element:", renderToStaticMarkup(label));

try {
  Object.assign(label.props as object, { children: ["Total: ", cents, " cents"] });
} catch (error) {
  console.log("caught:", String(error));
}

function TotalLabel(props: { cents: number }) {
  return createElement("p", null, "Total: ", props.cents, " cents");
}

const fresh = createElement(TotalLabel, { cents });
console.log("new element:", renderToStaticMarkup(fresh));
