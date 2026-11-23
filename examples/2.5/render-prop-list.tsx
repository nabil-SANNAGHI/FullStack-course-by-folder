// file: examples/2.5/render-prop-list.tsx
import type { Key, ReactNode } from "react";
import { renderToString } from "react-dom/server";

// The list owns the iteration and the markup around each item; the caller decides
// what one item looks like by passing a function.
type ListProps<T> = {
  items: readonly T[];
  getKey: (item: T) => Key;
  renderItem: (item: T) => ReactNode; // the render prop
};

function List<T>({ items, getKey, renderItem }: ListProps<T>) {
  return <ul>{items.map((item) => <li key={getKey(item)}>{renderItem(item)}</li>)}</ul>;
}

type Order = { id: string; totalCents: number };
const orders: Order[] = [{ id: "A-1", totalCents: 1250 }, { id: "A-2", totalCents: 90 }];

const html = renderToString(
  <List
    items={orders}
    getKey={(order) => order.id} // T is inferred as Order from items
    renderItem={(order) => <b>{`${order.id}: ${order.totalCents} cents`}</b>}
  />,
);
console.log(html);
