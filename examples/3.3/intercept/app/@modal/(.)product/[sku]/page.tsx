type Props = { params: Promise<{ sku: string }> };

export default async function QuickView({ params }: Props) {
  const { sku } = await params;
  return <dialog open>Quick view {sku}</dialog>;
}
