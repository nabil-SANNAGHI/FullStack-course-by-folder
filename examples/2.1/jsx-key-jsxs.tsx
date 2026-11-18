// file: examples/2.1/jsx-key-jsxs.tsx
import ts from "typescript";

const source = [
  'const one = <li key="mug">Mug</li>;',
  "const two = <p>Total: {cents}</p>;",
  "const many = <ul>{names.map((n) => <li key={n}>{n}</li>)}</ul>;",
].join("\n");

const compiled = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
});
console.log(compiled.outputText.trim());

const element = <li key="mug">Mug</li>;
console.log("key:", element.key, "| props:", element.props);
