import { cookies } from "next/headers";
import { Label } from "./Label";

export default async function FixedBadgePage() {
  const tenant = (await cookies()).get("tenant")?.value ?? "public";
  return (
    <main>
      <h1>Fixed badge</h1>
      <Label tenant={tenant} />
    </main>
  );
}
