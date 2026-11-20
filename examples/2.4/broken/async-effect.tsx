// file: examples/2.4/broken/async-effect.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

async function fetchStatus(id: string): Promise<string> {
  await sleep(10); // fake network delay
  return `${id}: shipped`;
}

// Broken: an async function returns a Promise, and React expects a cleanup or nothing.
function StatusBroken({ id }: { id: string }) {
  const [status, setStatus] = useState("loading");
  useEffect(async () => {
    setStatus(await fetchStatus(id));
  }, [id]);
  return <p>{status}</p>;
}

// Fixed: the async function lives inside the effect; the cleanup ignores old answers.
function Status({ id }: { id: string }) {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    let ignore = false;
    async function load() {
      const result = await fetchStatus(id);
      if (!ignore) setStatus(result);
    }
    void load();
    return () => {
      ignore = true;
    };
  }, [id]);
  return <p>{status}</p>;
}

for (const Component of [StatusBroken, Status]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component id="A-1" />)); // no <StrictMode>
  await act(() => sleep(30)); // the fake response arrives after 10 ms
  console.log(`${Component.name}: ${container.textContent}`);
  try {
    await act(() => root.unmount());
    console.log(`${Component.name}: unmounted`);
  } catch (error) {
    console.log(`${Component.name} unmount threw: ${(error as Error).message}`);
  }
}
await cleanup();
