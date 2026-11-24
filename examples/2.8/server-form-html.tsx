// file: examples/2.8/server-form-html.tsx
// No DOM needed: react-dom/server turns elements into an HTML string.
import { renderToString } from "react-dom/server";

async function placeOrder(formData: FormData) {
  console.log(String(formData.get("customer")));
}

function OrderForm({ action }: { action: string | ((formData: FormData) => void) }) {
  return (
    <form action={action}>
      <input name="customer" />
      <button>Place order</button>
    </form>
  );
}

const fold = (html: string) => html.replace(/(.{88})/g, "$1\n  ");
console.log("URL action:");
console.log(`  ${fold(renderToString(<OrderForm action="/orders" />))}`);
console.log("function action:");
console.log(`  ${fold(renderToString(<OrderForm action={placeOrder} />))}`);
