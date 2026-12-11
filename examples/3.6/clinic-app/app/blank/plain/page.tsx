// file: examples/3.6/clinic-app/app/blank/plain/page.tsx
import { saveStay } from "../actions";

export default function Page() {
  return (
    <main>
      <h1>No hole</h1>
      <form action={saveStay}>
        <button type="submit">Save</button>
      </form>
    </main>
  );
}
