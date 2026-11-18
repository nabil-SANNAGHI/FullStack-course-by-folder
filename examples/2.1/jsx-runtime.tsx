// file: examples/2.1/jsx-runtime.tsx
import { isDeepStrictEqual } from "node:util";
import { jsx } from "react/jsx-runtime";
import ts from "typescript";

const fromJsx = <h1 className="title">Acme Orders</h1>;
const fromCall = jsx("h1", { className: "title", children: "Acme Orders" });

console.log("type:", fromJsx.type, fromCall.type);
console.log("props:", fromJsx.props);
console.log("same description:", isDeepStrictEqual(fromJsx, fromCall));

const source = 'const title = <h1 className="title">Acme Orders</h1>;';
const compiled = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
});
console.log(compiled.outputText);
