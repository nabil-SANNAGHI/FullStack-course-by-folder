// file: examples/2.1/clinic-falsy-zero.tsx
import { renderToStaticMarkup } from "react-dom/server";

function CartBadgeBroken({ itemCount }: { itemCount: number }) {
  return <nav>Cart{itemCount && <span> ({itemCount})</span>}</nav>;
}

function CartBadgeFixed({ itemCount }: { itemCount: number }) {
  return <nav>Cart{itemCount > 0 && <span> ({itemCount})</span>}</nav>;
}

for (const itemCount of [2, 0]) {
  const broken = renderToStaticMarkup(<CartBadgeBroken itemCount={itemCount} />);
  const fixed = renderToStaticMarkup(<CartBadgeFixed itemCount={itemCount} />);
  console.log(`${itemCount}: broken ${broken}  fixed ${fixed}`);
}
