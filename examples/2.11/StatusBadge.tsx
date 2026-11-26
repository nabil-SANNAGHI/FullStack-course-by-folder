// file: examples/2.11/StatusBadge.tsx
import styles from "./StatusBadge.module.css";

export type Status = "open" | "shipped" | "cancelled";
const labels: Record<Status, string> = {
  open: "Open",
  shipped: "Shipped",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: Status }) {
  // Two classes: the base and the variant. Each lookup is `string | undefined`.
  const className = `${styles.badge} ${styles[status]}`;
  return <span className={className}>{labels[status]}</span>;
}
