// file: examples/3.6/clinic-app/app/admin/page.tsx
import { Suspense } from "react";
import { removeChecked, removeUnchecked } from "./actions";
import { isStaff } from "./session";

async function Panel() {
  // The page is guarded: only staff are shown the forms.
  if (!(await isStaff())) return <p>Staff only</p>;
  return (
    <>
      <form id="unchecked" action={removeUnchecked}>
        <input type="hidden" name="sku" value="mug-01" />
        <button type="submit">Remove (unchecked)</button>
      </form>
      <form id="checked" action={removeChecked}>
        <input type="hidden" name="sku" value="mug-01" />
        <button type="submit">Remove (checked)</button>
      </form>
    </>
  );
}

export default function Page() {
  return (
    <main>
      <Suspense fallback={<p>Loading</p>}>
        <Panel />
      </Suspense>
    </main>
  );
}
