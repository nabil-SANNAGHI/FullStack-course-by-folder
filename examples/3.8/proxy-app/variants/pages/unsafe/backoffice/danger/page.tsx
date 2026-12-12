// file: examples/3.8/proxy-app/variants/pages/unsafe/backoffice/danger/page.tsx
import { wipeAction } from "../../actions.ts";

export default function Danger() {
  return (
    <form action={wipeAction}>
      <button type="submit">Wipe</button>
    </form>
  );
}
