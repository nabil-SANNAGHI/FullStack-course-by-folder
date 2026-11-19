// file: examples/2.2/quiz/q4-index-remove.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function Lines({ names }: { names: readonly string[] }) {
  return (
    <ul>
      {names.map((name, index) => (
        <li key={index}>
          {name} <input aria-label={`Note for ${name}`} />
        </li>
      ))}
    </ul>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Lines names={["Mug", "Lamp", "Tea"]} />));
const inputs = container.querySelectorAll("input");
inputs.forEach((input, i) => (input.value = `note-${i + 1}`)); // the user types

await act(() => root.render(<Lines names={["Lamp", "Tea"]} />)); // remove Mug
for (const li of container.querySelectorAll("li")) {
  console.log(li.textContent?.trim(), li.querySelector("input")?.value);
}
await act(() => root.unmount());
await GlobalRegistrator.unregister();
