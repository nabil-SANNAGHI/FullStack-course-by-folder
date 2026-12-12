// file: examples/3.8/proxy-app/variants/pages/note/page.tsx
import { appendFileSync } from "node:fs";

async function save(): Promise<void> {
  "use server";
  appendFileSync("action.log", "NOTE-SAVED\n");
}

export default function Note() {
  return (
    <form action={save}>
      <button type="submit">Save note</button>
    </form>
  );
}
