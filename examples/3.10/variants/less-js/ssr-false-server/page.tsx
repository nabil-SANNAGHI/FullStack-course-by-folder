// file: examples/3.10/variants/less-js/ssr-false-server/page.tsx
import dynamic from "next/dynamic";

const HeavyList = dynamic(() => import("./HeavyList"), { ssr: false });

export default function LabPage() {
  return (
    <main>
      <h1>Lab</h1>
      <HeavyList />
    </main>
  );
}
