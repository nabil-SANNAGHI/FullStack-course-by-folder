// file: examples/2.1/element-object.tsx
import { createElement, isValidElement } from "react";

const element = createElement("h1", { className: "title" }, "Acme Orders");

console.log("type:", element.type);
console.log("props:", element.props);
console.log("key:", element.key);
console.log("valid element:", isValidElement(element));
console.log("element frozen:", Object.isFrozen(element));
console.log("props frozen:", Object.isFrozen(element.props));
