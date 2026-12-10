import { notFound } from "next/navigation";

export default async function SkuPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  if (sku === "nope") notFound();
  return <h1>{`Product ${sku}`}</h1>;
}
