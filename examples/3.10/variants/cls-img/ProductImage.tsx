import Image from "next/image";

type Props = { sku: string; name: string; hero?: boolean };

// No width, no height, no fill and no sized parent: the browser has no box to reserve.
export function ProductImage({ sku, name, hero = false }: Props) {
  return (
    <Image
      src={`/products/${sku}.jpg`}
      alt={name}
      sizes="(max-width: 768px) 100vw, 480px"
      preload={hero}
    />
  );
}
