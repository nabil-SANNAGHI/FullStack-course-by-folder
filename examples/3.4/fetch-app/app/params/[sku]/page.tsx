export function generateStaticParams() {
  return [{ sku: "tea-01" }];
}

export default async function SkuPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  return <h1>{sku}</h1>;
}
