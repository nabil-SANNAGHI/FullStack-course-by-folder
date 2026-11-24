// file: examples/2.8/optimistic-like.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Component, startTransition, useOptimistic, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

let failures = 0; // how many of the next saves fail
async function saveLike(): Promise<void> {
  await sleep(50); // a slow server
  if (failures > 0) {
    failures -= 1;
    throw new Error("like not saved");
  }
}

function LikeButton({ wrapAfterAwait }: { wrapAfterAwait: boolean }) {
  const [likes, setLikes] = useState(10);
  const [shownLikes, addOptimisticLike] = useOptimistic(likes);
  console.log(`  render: likes ${likes}, shown ${shownLikes}`);

  // A form action runs inside a transition, so the optimistic setter is allowed here.
  async function like() {
    addOptimisticLike((n) => n + 1);
    await saveLike();
    if (wrapAfterAwait) startTransition(() => setLikes((n) => n + 1));
    else setLikes((n) => n + 1); // after an await: not marked as a transition
  }
  return (
    <form action={like}>
      <button>Like ({shownLikes})</button>
    </form>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Something went wrong.</p> : this.props.children;
  }
}

const runs = [
  ["success, real update wrapped in startTransition", 0, true],
  ["success, real update not wrapped", 0, false],
  ["(b) the save throws", 1, true],
] as const;
for (const [title, failCount, wrapAfterAwait] of runs) {
  console.log(title);
  failures = failCount;
  const container = document.body.appendChild(document.createElement("div"));
  // Reduces React's caught-error report to one line.
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  boundary caught: ${String(error)}`),
  });
  await act(() => root.render(
    <Boundary>
      <LikeButton wrapAfterAwait={wrapAfterAwait} />
    </Boundary>,
  ));
  const button = container.querySelector("button");
  if (button === null) throw new Error("button not rendered");
  await act(async () => {
    button.click();
    await sleep(10);
    console.log(`  screen while saving: ${container.textContent}`);
    await sleep(100);
  });
  console.log(`  screen after: ${container.textContent}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
