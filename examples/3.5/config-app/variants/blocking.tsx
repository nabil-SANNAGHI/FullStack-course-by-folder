import { headers } from "next/headers";

export default async function Page() {
  const agent = (await headers()).get("user-agent") ?? "unknown";
  return <p>Agent {agent}</p>;
}
