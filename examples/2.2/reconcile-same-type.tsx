// file: examples/2.2/reconcile-same-type.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type OrderCardProps = { orderId: string; status: string; urgent: boolean };

function OrderCard({ orderId, status, urgent }: OrderCardProps) {
  return (
    <article className={urgent ? "card urgent" : "card"}>
      <h2>Order {orderId}</h2>
      <p>Status: {status}</p>
    </article>
  );
}

const container = document.createElement("div");
const root = createRoot(container);

await act(() => root.render(<OrderCard orderId="A-1001" status="paid" urgent={false} />));
console.log("before:", container.innerHTML);
const article = container.querySelector("article");
const heading = container.querySelector("h2");
const paragraph = container.querySelector("p");

await act(() => root.render(<OrderCard orderId="A-1001" status="packed" urgent />));
console.log("after: ", container.innerHTML);
console.log("same <article>:", container.querySelector("article") === article);
console.log("same <h2>:", container.querySelector("h2") === heading);
console.log("same <p>:", container.querySelector("p") === paragraph);

await act(() => root.unmount());
await GlobalRegistrator.unregister();
