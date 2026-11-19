// file: examples/2.3/quiz/q4-push.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

function Tags() {
  const [tags, setTags] = useState(["gift"]);
  const [bumps, setBumps] = useState(0);
  function addTag() {
    tags.push("fragile");
    setTags(tags);
  }
  return (
    <>
      <button onClick={addTag}>tag</button>
      <button onClick={() => setBumps(bumps + 1)}>bump</button>
      <p>{tags.join(",")}</p>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Tags />)); // no <StrictMode>
const [tag, bump] = container.querySelectorAll("button");
if (tag === undefined || bump === undefined) throw new Error("buttons missing");

await act(() => tag.click());
console.log(`after tag:  ${container.querySelector("p")?.textContent}`);
await act(() => bump.click());
console.log(`after bump: ${container.querySelector("p")?.textContent}`);
await act(() => root.unmount());
await cleanup();
