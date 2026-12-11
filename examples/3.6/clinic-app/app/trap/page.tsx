// file: examples/3.6/clinic-app/app/trap/page.tsx
import { placeFixed, placeTrapped } from "./actions";

export default function Page() {
  return (
    <main>
      <h1>Trap</h1>
      <form id="trapped" action={placeTrapped}>
        <button type="submit">Place (redirect in try)</button>
      </form>
      <form id="fixed" action={placeFixed}>
        <button type="submit">Place (redirect after try)</button>
      </form>
    </main>
  );
}
