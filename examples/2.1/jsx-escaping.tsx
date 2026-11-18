// file: examples/2.1/jsx-escaping.tsx
import { renderToStaticMarkup } from "react-dom/server";

const name = "<script>x()</script>";

function ProductName({ name }: { name: string }) {
  return <h2 title={name}>{name}</h2>;
}

console.log(renderToStaticMarkup(<ProductName name={name} />));
