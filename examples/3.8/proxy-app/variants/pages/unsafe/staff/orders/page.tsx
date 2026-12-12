// file: examples/3.8/proxy-app/variants/pages/unsafe/staff/orders/page.tsx
import { wipeAction } from "../../actions.ts";

export default function StaffOrders() {
  return (
    <form action={wipeAction}>
      <button type="submit">Wipe (staff view)</button>
    </form>
  );
}
