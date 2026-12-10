import { cookies, headers } from "next/headers";

export default async function CookiesPage() {
  const jar = await cookies();
  const tenant = jar.get("tenant")?.value ?? "none";
  const agent = (await headers()).get("user-agent") ?? "unknown";
  return (
    <main>
      <h1>{`Tenant: ${tenant}`}</h1>
      <p>{`UA: ${agent.slice(0, 20)}`}</p>
    </main>
  );
}
