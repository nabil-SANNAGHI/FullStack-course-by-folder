// file: examples/3.8/proxy-app/variants/pages/nosusp/page.tsx
import { headers } from "next/headers";

export default async function NoSuspensePage() {
  const tenant = (await headers()).get("x-tenant-id") ?? "none";
  return <p>{`tenant=${tenant}`}</p>;
}
