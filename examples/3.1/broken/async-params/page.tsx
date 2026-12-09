type Props = { params: Promise<{ sku: string }> };

export default function ProductPage({ params }: Props) {
  return <h1>{params.sku}</h1>;
}
