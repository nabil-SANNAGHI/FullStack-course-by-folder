// file: examples/3.6/clinic-app/app/double/page.tsx
import { orderNaive, orderOnce } from "./actions";
import { NaiveForm, OnceForm, PendingForm } from "./Forms";

export default function Page() {
  return (
    <main>
      <NaiveForm action={orderNaive} />
      <PendingForm action={orderNaive} />
      <OnceForm action={orderOnce} />
      <form id="once-plain" action={orderOnce}>
        <button type="submit">Order (no request id)</button>
      </form>
    </main>
  );
}
