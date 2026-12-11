// file: examples/3.6/actions-app/app/outcomes/typed/TypedForms.tsx
"use client";

import { useActionState } from "react";
import {
  placeOrder,
  placeTrapped,
  refuseTyped,
  type PlaceState,
  type RefuseState,
} from "../outcomes-actions";

const idle: PlaceState = { status: "idle" };
const idleRefuse: RefuseState = { status: "idle" };

function Message({ state }: { state: PlaceState }) {
  return <p className="msg">{state.status === "rejected" ? state.message : ""}</p>;
}

export function TypedForms() {
  const [placed, place] = useActionState(placeOrder, idle);
  const [trapped, trap] = useActionState(placeTrapped, idle);
  const [refused, refuse] = useActionState(refuseTyped, idleRefuse);
  return (
    <>
      <form id="place" action={place}>
        <input name="sku" aria-label="SKU" defaultValue="" />
        <button type="submit">Place</button>
        <Message state={placed} />
      </form>
      <form id="trapped" action={trap}>
        <input name="sku" aria-label="SKU" defaultValue="MUG-03" />
        <button type="submit">Place (redirect in try)</button>
        <Message state={trapped} />
      </form>
      <form id="refuse" action={refuse}>
        <button type="submit">Refuse by returning</button>
        <p className="msg">{refused.status === "refused" ? refused.reason : ""}</p>
      </form>
    </>
  );
}
