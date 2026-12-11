// file: examples/3.7/get-caching/admin/page.tsx
import { publish } from "./actions";

export default function Admin() {
  return (
    <form action={publish}>
      <button type="submit">Publish mug-03</button>
    </form>
  );
}
