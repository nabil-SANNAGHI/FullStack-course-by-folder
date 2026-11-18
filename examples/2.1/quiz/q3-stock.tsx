// file: examples/2.1/quiz/q3-stock.tsx
import { renderToStaticMarkup } from "react-dom/server";

function Stock({ count }: { count: number }) {
  return <p>In stock{count && <b>: {count}</b>}</p>;
}

console.log(renderToStaticMarkup(<Stock count={3} />));
console.log(renderToStaticMarkup(<Stock count={0} />));
