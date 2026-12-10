type Props = { params: Promise<{ sku: string }> };

export default async function ProductPage({ params }: Props) {
  const { sku } = await params;
  return <h1>Product page {sku}</h1>;
}
