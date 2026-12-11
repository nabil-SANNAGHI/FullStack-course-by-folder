// file: examples/3.6/broken/status-in-server.tsx
import { useFormStatus } from "react-dom";

export default function Page() {
  const { pending } = useFormStatus();
  return <p>{pending ? "Adding..." : "Idle"}</p>;
}
