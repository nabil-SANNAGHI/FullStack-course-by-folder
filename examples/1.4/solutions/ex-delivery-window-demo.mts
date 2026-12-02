// file: examples/1.4/solutions/ex-delivery-window-demo.mts
import { deliveryDeadline } from "./ex-delivery-window.mts";

// The starter's two Thursday orders, before each 2026 DST change in New York
for (const placed of ["2026-03-05T15:00:00Z", "2026-10-29T15:00:00Z"]) {
  const deadline = deliveryDeadline(Temporal.Instant.from(placed), "America/New_York");
  console.log(placed, "->", deadline);
}
