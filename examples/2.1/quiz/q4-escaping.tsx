// file: examples/2.1/quiz/q4-escaping.tsx
import { renderToStaticMarkup } from "react-dom/server";

const label = "<i>Mug</i>";
console.log(renderToStaticMarkup(<h2 title={label}>{label}</h2>));
