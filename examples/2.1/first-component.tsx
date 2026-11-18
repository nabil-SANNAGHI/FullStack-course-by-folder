// file: examples/2.1/first-component.tsx
import { createElement } from "react";
import { renderToString } from "react-dom/server";

type GreetingProps = { name: string };

function Greeting(props: GreetingProps) {
  return createElement("p", { className: "greeting" }, "Hello, ", props.name);
}

const element = createElement(Greeting, { name: "Acme" });

console.log("element type is the function:", element.type === Greeting);
console.log(renderToString(element));
console.log(renderToString(createElement(Greeting, { name: "Ada" })));

const described = Greeting({ name: "Acme" });
console.log("calling Greeting directly returns a", described.type, "element");
