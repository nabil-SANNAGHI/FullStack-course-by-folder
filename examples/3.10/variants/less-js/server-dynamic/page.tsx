// file: examples/3.10/variants/less-js/server-dynamic/page.tsx
// A Server Component that wraps the static Panel in next/dynamic.
import dynamic from "next/dynamic";

const Panel = dynamic(() => import("./Panel").then((m) => m.Panel));

export default function LabPage() {
  return (
    <main>
      <h1>Lab</h1>
      <Panel />
    </main>
  );
}
