// file: examples/2.8/solutions/ex-newsletter.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

// A function where a URL used to go: React calls it with the form's FormData.
async function subscribe(formData: FormData) {
  await sleep(20); // a slow server
  console.log(`subscribed: ${String(formData.get("email"))}`);
}

function Newsletter() {
  return (
    <form action={subscribe}>
      <label>
        E-mail <input name="email" type="email" />
      </label>
      <button>Subscribe</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Newsletter />)); // no <StrictMode>
const input = container.querySelector("input");
const button = container.querySelector("button");
if (input === null || button === null) throw new Error("form not rendered");
input.value = "ada@example.com"; // uncontrolled: the DOM holds the value
await act(async () => {
  button.click();
  await sleep(100);
});
console.log(`field afterwards: "${input.value}"`); // reset after the Action ended
await act(() => root.unmount());
await cleanup();
