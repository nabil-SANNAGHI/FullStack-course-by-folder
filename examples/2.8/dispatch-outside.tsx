// file: examples/2.8/dispatch-outside.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, startTransition, useActionState } from "react";
import { createRoot } from "react-dom/client";

async function increment(previous: number) {
  await sleep(50);
  return previous + 1;
}

function Counter({ fixed }: { fixed: boolean }) {
  const [count, dispatchAction, isPending] = useActionState(increment, 0);
  console.log(`  render: isPending ${isPending}, count ${count}`);
  // Broken: a plain click handler is not an Action. Fixed: start a transition.
  const onClick = fixed ? () => startTransition(() => dispatchAction()) : dispatchAction;
  return <button onClick={() => onClick()}>Add one</button>;
}

for (const fixed of [false, true]) {
  console.log(fixed ? "fixed" : "broken");
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Counter fixed={fixed} />));
  await act(async () => {
    container.querySelector("button")?.click();
    await sleep(100);
  });
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
